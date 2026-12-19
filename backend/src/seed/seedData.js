import 'dotenv/config';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import Movie from '../models/Movie.js';
import Showtime from '../models/Showtime.js';
import Booking from '../models/Booking.js';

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
    title: '3 Idiots',
    description:
      'Two friends embark on a quest across India to find their long-lost college companion who once inspired them to think differently about life, friendship, and success.',
    genre: 'Comedy',
    duration: 170,
    language: 'Hindi',
    releaseDate: new Date('2009-12-25'),
    rating: 'U/A',
    score: 8.4,
    director: 'Rajkumar Hirani',
    cast: ['Aamir Khan', 'R. Madhavan', 'Sharman Joshi', 'Kareena Kapoor'],
    posterUrl: '/posters/3-idiots.jpg',
  },
  {
    title: 'Dangal',
    description:
      'Former wrestler Mahavir Singh Phogat trains his daughters Geeta and Babita against all odds to become India’s first world-class female wrestlers on the international stage.',
    genre: 'Drama',
    duration: 161,
    language: 'Hindi',
    releaseDate: new Date('2016-12-23'),
    rating: 'U',
    score: 8.3,
    director: 'Nitesh Tiwari',
    cast: ['Aamir Khan', 'Fatima Sana Shaikh', 'Sanya Malhotra', 'Sakshi Tanwar'],
    posterUrl: '/posters/dangal.jpg',
  },
  {
    title: 'Dilwale Dulhania Le Jayenge',
    description:
      'Raj and Simran meet during a summer Eurail trip across Europe and fall in love, leading Raj to travel to Punjab to win over her traditional family.',
    genre: 'Romance',
    duration: 189,
    language: 'Hindi',
    releaseDate: new Date('1995-10-20'),
    rating: 'U',
    score: 8.0,
    director: 'Aditya Chopra',
    cast: ['Shah Rukh Khan', 'Kajol', 'Amrish Puri', 'Farida Jalal'],
    posterUrl: '/posters/ddlj.jpg',
  },
  {
    title: 'Andhadhun',
    description:
      'A talented pianist pretending to be blind becomes entangled in a web of unexpected crimes and shifting loyalties after witnessing a murder.',
    genre: 'Thriller',
    duration: 139,
    language: 'Hindi',
    releaseDate: new Date('2018-10-05'),
    rating: 'U/A',
    score: 8.2,
    director: 'Sriram Raghavan',
    cast: ['Ayushmann Khurrana', 'Tabu', 'Radhika Apte', 'Anil Dhawan'],
    posterUrl: '/posters/andhadhun.jpg',
  },
  {
    title: 'Jawan',
    description:
      'A man driven by a personal vendetta sets out to rectify societal wrongs alongside a team of skilled women, confronting a ruthless arms dealer and his own past.',
    genre: 'Action',
    duration: 169,
    language: 'Hindi',
    releaseDate: new Date('2023-09-07'),
    rating: 'U/A',
    score: 7.5,
    director: 'Atlee',
    cast: ['Shah Rukh Khan', 'Nayanthara', 'Vijay Sethupathi', 'Deepika Padukone'],
    posterUrl: '/posters/jawan.jpg',
  },
  {
    title: 'Krrish',
    description:
      'Krishna, raised in the hills with extraordinary inherited abilities, travels to Singapore to follow his love and rises as a masked superhero when a scientist’s invention threatens humanity.',
    genre: 'Sci-Fi',
    duration: 154,
    language: 'Hindi',
    releaseDate: new Date('2006-06-23'),
    rating: 'U',
    score: 6.5,
    director: 'Rakesh Roshan',
    cast: ['Hrithik Roshan', 'Priyanka Chopra', 'Rekha', 'Naseeruddin Shah'],
    posterUrl: '/posters/krrish.jpg',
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
      await Booking.deleteMany({});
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
