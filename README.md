# IMovies – Movie Ticket Booking System

A full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) movie ticket booking application with JWT authentication, real-time seat availability via Socket.IO, Bootstrap 5 responsive UI, and MongoDB persistence.

## Features

- **Secure Authentication (JWT)**: User registration, login, password hashing (`bcryptjs`), and protected booking routes.
- **Movie Browsing**: Search by movie title, description, or cast, and filter by genre.
- **Movie Details & Showtime Selection**: Synopsis, cast, director, rating, duration, and date-grouped showtimes with live remaining seat counts.
- **Interactive Real-Time Seat Selection**: Theater seat map with live Socket.IO updates for both newly booked/cancelled seats and live temporary holds across connected clients, backed by atomic MongoDB seat locking.
- **Ticket Booking Management**: View confirmed and cancelled bookings with booking reference codes, seat details, and cancellation with instant seat release.

## Project Structure

```
├── backend/
│   ├── src/
│   │   ├── config/db.js
│   │   ├── middleware/auth.js
│   │   ├── models/        # User, Movie, Showtime, Booking
│   │   ├── routes/        # authRoutes, movieRoutes, showtimeRoutes, bookingRoutes
│   │   ├── seed/seedData.js
│   │   ├── sockets/seatSocket.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── public/posters/    # Local SVG movie posters
│   ├── src/
│   │   ├── api/client.js
│   │   ├── components/    # Navbar, MovieCard, ProtectedRoute
│   │   ├── context/AuthContext.jsx
│   │   ├── pages/         # Home, MovieDetails, SeatSelection, Bookings, Login, Register
│   │   └── styles/custom.css
│   ├── vite.config.js
│   └── package.json
└── package.json
```

## Setup & Running Locally

### Prerequisites
- Node.js (v18+)
- MongoDB running locally on `mongodb://127.0.0.1:27017/imovies` (or update `backend/.env`)

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Start Backend & Seed MongoDB
The backend automatically seeds sample movies and upcoming showtimes if the `movies` collection is empty:
```bash
npm run start:backend
```

### 3. Start Frontend
In a separate terminal:
```bash
npm run start:frontend
```

Open `http://localhost:5173` in your browser.
