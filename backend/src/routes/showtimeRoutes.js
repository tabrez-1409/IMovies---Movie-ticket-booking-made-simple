import express from 'express';
import mongoose from 'mongoose';
import Showtime from '../models/Showtime.js';

const router = express.Router();

// GET /api/showtimes/movie/:movieId - get all showtimes for a movie
router.get('/movie/:movieId', async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.movieId)) {
      return res.status(404).json({ message: 'Movie not found.' });
    }

    const showtimes = await Showtime.find({ movie: req.params.movieId })
      .sort({ date: 1, time: 1 })
      .lean();

    const enriched = showtimes.map((st) => {
      const totalSeats = st.rows * st.seatsPerRow;
      return {
        ...st,
        totalSeats,
        availableSeats: Math.max(0, totalSeats - (st.bookedSeats?.length || 0)),
      };
    });

    return res.json({ showtimes: enriched });
  } catch (error) {
    return next(error);
  }
});

// GET /api/showtimes/:id - get showtime details and current seat availability
router.get('/:id', async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Showtime not found.' });
    }

    const showtime = await Showtime.findById(req.params.id).populate('movie');
    if (!showtime) {
      return res.status(404).json({ message: 'Showtime not found.' });
    }

    return res.json({ showtime });
  } catch (error) {
    return next(error);
  }
});

export default router;
