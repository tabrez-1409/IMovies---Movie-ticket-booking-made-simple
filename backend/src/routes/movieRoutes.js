import express from 'express';
import mongoose from 'mongoose';
import Movie from '../models/Movie.js';

const router = express.Router();

// GET /api/movies - list movies with optional search and genre/language filters
router.get('/', async (req, res, next) => {
  try {
    const { search, genre, language } = req.query;
    const filter = {};

    if (search && String(search).trim()) {
      const regex = new RegExp(String(search).trim(), 'i');
      filter.$or = [{ title: regex }, { description: regex }, { cast: regex }];
    }
    if (genre && genre !== 'All') {
      filter.genre = new RegExp(`^${String(genre).trim()}$`, 'i');
    }
    if (language && language !== 'All') {
      filter.language = new RegExp(`^${String(language).trim()}$`, 'i');
    }

    const movies = await Movie.find(filter).sort({ releaseDate: -1, title: 1 });
    return res.json({ movies });
  } catch (error) {
    return next(error);
  }
});

// GET /api/movies/:id - fetch a single movie by ID
router.get('/:id', async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ message: 'Movie not found.' });
    }

    const movie = await Movie.findById(req.params.id);
    if (!movie) {
      return res.status(404).json({ message: 'Movie not found.' });
    }

    return res.json({ movie });
  } catch (error) {
    return next(error);
  }
});

export default router;
