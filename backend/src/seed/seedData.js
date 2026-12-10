import 'dotenv/config';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import Movie from '../models/Movie.js';
import Showtime from '../models/Showtime.js';

const getUpcomingDateStrings = (daysCount = 3) => {
  const dates = [];
  const base = new Date();
  for (let i = 0; i < daysCount; i += 1) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    dates.push(`${yyyy}-${mm}-${dd}`);
  }
  return dates;
};

const MOVIES_SEED = [
  {
    title: 'Galactic Horizon',
    description:
      'When a deep-space relay goes dark beyond Neptune, Commander Elena Vance leads a four-person rescue crew into an uncharted gravitational anomaly where time moves differently.',
    genre: 'Sci-Fi',
    duration: 142,
    language: 'English',
    releaseDate: new Date('2026-11-14'),
    rating: 'PG-13',
    score: 8.7,
    director: 'Marcus Vance',
    cast: ['Clara Chen', 'Liam Thorne', 'Nadia Okafor', 'David Park'],
    posterUrl: '/posters/galactic-horizon.svg',
  },
  {
    title: 'Crimson Alley',
    description:
      'An investigative journalist uncovers a decades-old cipher hidden inside city transit records, forcing her to outmaneuver a shadowy syndicate before dawn.',
    genre: 'Thriller',
    duration: 118,
    language: 'English',
    releaseDate: new Date('2026-11-28'),
    rating: 'R',
    score: 8.3,
    director: 'Sofia Navarro',
    cast: ['Maya Lin', 'Julian Mercer', 'Tomasz Nowak'],
    posterUrl: '/posters/crimson-alley.svg',
  },
  {
    title: 'The Last Symphony',
    description:
      'A celebrated cellist losing her hearing collaborates with a young street composer to stage one unforgettable concert at the historic Grand Conservatory.',
    genre: 'Drama',
    duration: 126,
    language: 'English',
    releaseDate: new Date('2026-10-22'),
    rating: 'PG',
    score: 8.9,
    director: 'Arthur Pendelton',
    cast: ['Elena Rostova', 'Noah Sterling', 'Hannah Brooks'],
    posterUrl: '/posters/last-symphony.svg',
  },
  {
    title: 'Shadow Protocol',
    description:
      'After an encrypted satellite key is stolen during an international summit, two rival agents must forge an uneasy alliance across three continents.',
    genre: 'Action',
    duration: 134,
    language: 'English',
    releaseDate: new Date('2026-12-01'),
    rating: 'PG-13',
    score: 8.1,
    director: 'Kenji Takahashi',
    cast: ['Devon Cross', 'Aria Kapoor', 'Victor Solis'],
    posterUrl: '/posters/shadow-protocol.svg',
  },
  {
    title: 'Starlight Express',
    description:
      'Two strangers stranded by a winter storm in a mountain railway station swap stories and discover their lives have been intertwined for years.',
    genre: 'Romance',
    duration: 109,
    language: 'English',
    releaseDate: new Date('2026-11-05'),
    rating: 'PG',
    score: 7.9,
    director: 'Claire Moreau',
    cast: ['Sophie Laurent', 'Daniel Reyes', 'Mina Patel'],
    posterUrl: '/posters/starlight-express.svg',
  },
  {
    title: 'Cloudburst Kingdom',
    description:
      'A spirited young cartographer and her clockwork owl set sail across floating sky islands to restore the wind turbines before the autumn gale arrives.',
    genre: 'Animation',
    duration: 102,
    language: 'English',
    releaseDate: new Date('2026-12-04'),
    rating: 'G',
    score: 8.6,
    director: 'Hana Sato',
    cast: ['Emily Park', 'Samir Verma', 'Grace Holloway'],
    posterUrl: '/posters/cloudburst-kingdom.svg',
  },
];

const SHOWTIME_TEMPLATES = [
  { theater: 'IMovies IMAX Hall 1', time: '11:30', price: 14.5, preBooked: ['C4', 'C5', 'D5'] },
  { theater: 'IMovies Screen 2', time: '15:00', price: 12.0, preBooked: ['B3', 'B4'] },
  { theater: 'IMovies Dolby Hall 3', time: '18:30', price: 15.0, preBooked: ['D4', 'D5', 'D6', 'E5'] },
  { theater: 'IMovies Screen 4', time: '21:15', price: 13.0, preBooked: ['C6', 'C7'] },
];

export const seedDatabaseIfEmpty = async () => {
  const existingCount = await Movie.countDocuments();
  if (existingCount > 0) {
    return false;
  }

  const createdMovies = await Movie.insertMany(MOVIES_SEED);
  const dates = getUpcomingDateStrings(3);
  const showtimesToInsert = [];

  createdMovies.forEach((movie, movieIdx) => {
    dates.forEach((date, dateIdx) => {
      SHOWTIME_TEMPLATES.forEach((tpl, tplIdx) => {
        // Vary pre-booked seats slightly per movie/slot while keeping plenty available
        const shouldPreBook = (movieIdx + dateIdx + tplIdx) % 2 === 0;
        showtimesToInsert.push({
          movie: movie._id,
          theater: tpl.theater,
          date,
          time: tpl.time,
          price: tpl.price,
          rows: 6,
          seatsPerRow: 10,
          bookedSeats: shouldPreBook ? tpl.preBooked : [],
        });
      });
    });
  });

  await Showtime.insertMany(showtimesToInsert);
  console.log(`Seeded ${createdMovies.length} movies and ${showtimesToInsert.length} showtimes.`);
  return true;
};

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  (async () => {
    try {
      await connectDB();
      await Movie.deleteMany({});
      await Showtime.deleteMany({});
      await seedDatabaseIfEmpty();
      await mongoose.disconnect();
      process.exit(0);
    } catch (error) {
      console.error('Seed failed:', error);
      process.exit(1);
    }
  })();
}
