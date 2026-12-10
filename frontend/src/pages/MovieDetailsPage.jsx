import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../api/client.js';

const formatDateLabel = (dateStr) => {
  const [year, month, day] = dateStr.split('-').map(Number);
  const dateObj = new Date(year, month - 1, day);
  return dateObj.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
};

export default function MovieDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [movie, setMovie] = useState(null);
  const [showtimes, setShowtimes] = useState([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDetails = async () => {
      try {
        setLoading(true);
        const [movieRes, showtimeRes] = await Promise.all([
          api.get(`/movies/${id}`),
          api.get(`/showtimes/movie/${id}`),
        ]);
        setMovie(movieRes.data.movie);
        const loadedShowtimes = showtimeRes.data.showtimes || [];
        setShowtimes(loadedShowtimes);
        if (loadedShowtimes.length > 0) {
          setSelectedDate(loadedShowtimes[0].date);
        }
        setError('');
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load movie details.');
      } finally {
        setLoading(false);
      }
    };
    fetchDetails();
  }, [id]);

  const availableDates = useMemo(() => {
    return Array.from(new Set(showtimes.map((s) => s.date)));
  }, [showtimes]);

  const showtimesForDate = useMemo(() => {
    return showtimes.filter((s) => s.date === selectedDate);
  }, [showtimes, selectedDate]);

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-danger" role="status">
          <span className="visually-hidden">Loading movie...</span>
        </div>
      </div>
    );
  }

  if (error || !movie) {
    return (
      <div className="container py-5">
        <div className="alert alert-danger">{error || 'Movie not found.'}</div>
        <Link to="/" className="btn btn-outline-secondary">
          <i className="bi bi-arrow-left me-1" />
          Back to Movies
        </Link>
      </div>
    );
  }

  return (
    <div className="container py-4">
      <nav aria-label="breadcrumb" className="mb-4">
        <ol className="breadcrumb">
          <li className="breadcrumb-item">
            <Link to="/" className="text-decoration-none text-danger">
              Movies
            </Link>
          </li>
          <li className="breadcrumb-item active" aria-current="page">
            {movie.title}
          </li>
        </ol>
      </nav>

      {/* Movie Details Card */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body p-4">
          <div className="row g-4 align-items-start">
            <div className="col-md-4 col-lg-3 text-center">
              <img
                src={movie.posterUrl}
                alt={`${movie.title} poster`}
                className="movie-detail-poster"
              />
            </div>

            <div className="col-md-8 col-lg-9">
              <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                <span className="badge text-bg-danger">{movie.genre}</span>
                <span className="badge text-bg-dark">{movie.rating}</span>
                <span className="badge text-bg-light border text-dark">{movie.language}</span>
                <span className="badge text-bg-warning text-dark">
                  <i className="bi bi-star-fill me-1" />
                  {movie.score?.toFixed(1)} / 10
                </span>
              </div>

              <h1 className="fw-bold mb-3">{movie.title}</h1>

              <p className="text-secondary fs-6 mb-4">{movie.description}</p>

              <div className="row g-3 text-secondary small">
                <div className="col-sm-6 col-lg-4">
                  <div className="p-3 bg-light rounded">
                    <div className="fw-semibold text-dark">Duration</div>
                    <div>{movie.duration} minutes</div>
                  </div>
                </div>
                <div className="col-sm-6 col-lg-4">
                  <div className="p-3 bg-light rounded">
                    <div className="fw-semibold text-dark">Director</div>
                    <div>{movie.director}</div>
                  </div>
                </div>
                <div className="col-sm-12 col-lg-4">
                  <div className="p-3 bg-light rounded">
                    <div className="fw-semibold text-dark">Release Date</div>
                    <div>{new Date(movie.releaseDate).toLocaleDateString()}</div>
                  </div>
                </div>
              </div>

              {movie.cast?.length > 0 && (
                <div className="mt-4">
                  <h6 className="fw-bold text-dark mb-2">Cast</h6>
                  <div className="d-flex flex-wrap gap-2">
                    {movie.cast.map((actor) => (
                      <span key={actor} className="badge rounded-pill text-bg-light border text-dark">
                        {actor}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Showtime Selection Section */}
      <div className="card border-0 shadow-sm">
        <div className="card-body p-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <div>
              <h3 className="h4 fw-bold mb-1">Select a Showtime</h3>
              <p className="text-muted small mb-0">
                Choose a date and screening time to view real-time seat availability.
              </p>
            </div>
          </div>

          {availableDates.length === 0 ? (
            <div className="alert alert-info mb-0">
              No showtimes are currently scheduled for this movie.
            </div>
          ) : (
            <>
              <ul className="nav nav-pills gap-2 mb-4">
                {availableDates.map((dateStr) => (
                  <li key={dateStr} className="nav-item">
                    <button
                      type="button"
                      className={`nav-link ${
                        selectedDate === dateStr ? 'active bg-danger' : 'border text-dark bg-white'
                      }`}
                      onClick={() => setSelectedDate(dateStr)}
                    >
                      <i className="bi bi-calendar-event me-2" />
                      {formatDateLabel(dateStr)}
                    </button>
                  </li>
                ))}
              </ul>

              <div className="row g-3">
                {showtimesForDate.map((st) => {
                  const soldOut = st.availableSeats <= 0;
                  return (
                    <div key={st._id} className="col-sm-6 col-md-4 col-lg-3">
                      <button
                        type="button"
                        disabled={soldOut}
                        onClick={() => navigate(`/showtimes/${st._id}/seats`)}
                        className={`btn w-100 p-3 showtime-btn border ${
                          soldOut
                            ? 'btn-light text-muted'
                            : 'btn-outline-dark bg-white shadow-sm'
                        }`}
                      >
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <span className="fs-5 fw-bold text-danger">{st.time}</span>
                          <span className="badge text-bg-light border text-dark">
                            ${st.price.toFixed(2)}
                          </span>
                        </div>
                        <div className="small fw-semibold text-dark mb-1">{st.theater}</div>
                        <div className="small text-muted">
                          {soldOut ? (
                            <span className="text-danger fw-semibold">Sold Out</span>
                          ) : (
                            <span>
                              <i className="bi bi-grid-3x3-gap me-1" />
                              {st.availableSeats} / {st.totalSeats} seats left
                            </span>
                          )}
                        </div>
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
