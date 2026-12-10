import mongoose from 'mongoose';

const showtimeSchema = new mongoose.Schema(
  {
    movie: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Movie',
      required: true,
      index: true,
    },
    theater: {
      type: String,
      required: true,
      trim: true,
    },
    date: {
      type: String,
      required: true, // Format: YYYY-MM-DD
    },
    time: {
      type: String,
      required: true, // Format: HH:mm (24h) or display label e.g. 14:30
    },
    price: {
      type: Number,
      required: true,
      min: [1, 'Ticket price must be positive'],
    },
    rows: {
      type: Number,
      default: 6,
      min: 1,
      max: 15,
    },
    seatsPerRow: {
      type: Number,
      default: 10,
      min: 1,
      max: 20,
    },
    bookedSeats: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

showtimeSchema.methods.getValidSeatSet = function getValidSeatSet() {
  const valid = new Set();
  for (let r = 0; r < this.rows; r += 1) {
    const rowLetter = String.fromCharCode(65 + r);
    for (let s = 1; s <= this.seatsPerRow; s += 1) {
      valid.add(`${rowLetter}${s}`);
    }
  }
  return valid;
};

const Showtime = mongoose.model('Showtime', showtimeSchema);
export default Showtime;
