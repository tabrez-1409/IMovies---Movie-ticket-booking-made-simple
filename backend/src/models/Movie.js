import mongoose from 'mongoose';

const movieSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Movie title is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Movie description is required'],
      trim: true,
    },
    genre: {
      type: String,
      required: [true, 'Genre is required'],
      trim: true,
    },
    duration: {
      type: Number,
      required: [true, 'Duration in minutes is required'],
      min: [1, 'Duration must be positive'],
    },
    language: {
      type: String,
      required: [true, 'Language is required'],
      trim: true,
    },
    releaseDate: {
      type: Date,
      required: true,
    },
    rating: {
      type: String,
      default: 'PG-13',
      trim: true,
    },
    score: {
      type: Number,
      min: 0,
      max: 10,
      default: 8.0,
    },
    director: {
      type: String,
      required: true,
      trim: true,
    },
    cast: {
      type: [String],
      default: [],
    },
    posterUrl: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

const Movie = mongoose.model('Movie', movieSchema);
export default Movie;
