import express from 'express';
import crypto from 'crypto';
import mongoose from 'mongoose';
import Booking from '../models/Booking.js';
import Showtime from '../models/Showtime.js';
import { protect } from '../middleware/auth.js';
import { broadcastBookedSeats } from '../sockets/seatSocket.js';

const router = express.Router();

const generateBookingCode = () => {
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `IMV-${randomPart}`;
};

// POST /api/bookings - create a new ticket booking with atomic seat reservation
router.post('/', protect, async (req, res, next) => {
  try {
    const { showtimeId, seats } = req.body;

    if (!showtimeId || !mongoose.Types.ObjectId.isValid(showtimeId)) {
      return res.status(400).json({ message: 'Valid showtimeId is required.' });
    }

    if (!Array.isArray(seats) || seats.length === 0) {
      return res.status(400).json({ message: 'Please select at least one seat.' });
    }

    const uniqueSeats = [...new Set(seats.map((s) => String(s).trim().toUpperCase()))];
    if (uniqueSeats.length > 10) {
      return res.status(400).json({ message: 'You can book at most 10 seats per transaction.' });
    }

    const showtime = await Showtime.findById(showtimeId);
    if (!showtime) {
      return res.status(404).json({ message: 'Showtime not found.' });
    }

    const validSeats = showtime.getValidSeatSet();
    const invalidSeats = uniqueSeats.filter((seat) => !validSeats.has(seat));
    if (invalidSeats.length > 0) {
      return res.status(400).json({
        message: `Invalid seat selection: ${invalidSeats.join(', ')}`,
      });
    }

    // Atomically lock seats in MongoDB only if none of them are already booked
    const updatedShowtime = await Showtime.findOneAndUpdate(
      {
        _id: showtimeId,
        bookedSeats: { $nin: uniqueSeats },
      },
      {
        $addToSet: { bookedSeats: { $each: uniqueSeats } },
      },
      { new: true }
    );

    if (!updatedShowtime) {
      const latest = await Showtime.findById(showtimeId);
      const conflicts = uniqueSeats.filter((s) => latest?.bookedSeats.includes(s));
      return res.status(409).json({
        message: `Sorry, seat(s) ${conflicts.join(', ')} were just booked. Please select different seats.`,
        bookedSeats: latest?.bookedSeats || [],
      });
    }

    const totalPrice = Number((uniqueSeats.length * showtime.price).toFixed(2));

    let booking;
    try {
      booking = await Booking.create({
        bookingCode: generateBookingCode(),
        user: req.user._id,
        movie: showtime.movie,
        showtime: showtime._id,
        seats: uniqueSeats.sort(),
        totalPrice,
        status: 'Confirmed',
      });
    } catch (bookingErr) {
      // Roll back the reserved seats if booking record creation fails
      await Showtime.findByIdAndUpdate(showtimeId, {
        $pull: { bookedSeats: { $in: uniqueSeats } },
      });
      throw bookingErr;
    }

    const populatedBooking = await Booking.findById(booking._id)
      .populate('movie')
      .populate('showtime');

    const io = req.app.get('io');
    broadcastBookedSeats(io, showtime._id, updatedShowtime.bookedSeats);

    return res.status(201).json({ booking: populatedBooking });
  } catch (error) {
    return next(error);
  }
});

// GET /api/bookings/my - list current authenticated user's bookings
router.get('/my', protect, async (req, res, next) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .populate('movie')
      .populate('showtime')
      .sort({ createdAt: -1 });

    return res.json({ bookings });
  } catch (error) {
    return next(error);
  }
});

// PATCH /api/bookings/:id/cancel - cancel user's confirmed booking and free seats in real time
router.patch('/:id/cancel', protect, async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Booking not found.' });
    }

    const booking = await Booking.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found.' });
    }

    if (booking.status === 'Cancelled') {
      return res.status(400).json({ message: 'This booking is already cancelled.' });
    }

    booking.status = 'Cancelled';
    await booking.save();

    const updatedShowtime = await Showtime.findByIdAndUpdate(
      booking.showtime,
      { $pull: { bookedSeats: { $in: booking.seats } } },
      { new: true }
    );

    if (updatedShowtime) {
      const io = req.app.get('io');
      broadcastBookedSeats(io, updatedShowtime._id, updatedShowtime.bookedSeats);
    }

    const populatedBooking = await Booking.findById(booking._id)
      .populate('movie')
      .populate('showtime');

    return res.json({ booking: populatedBooking });
  } catch (error) {
    return next(error);
  }
});

export default router;
