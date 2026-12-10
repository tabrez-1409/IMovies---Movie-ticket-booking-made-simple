import { Link } from 'react-router-dom';

export default function MovieCard({ movie }) {
  return (
    <div className="card h-100 shadow-sm movie-card">
      <div className="movie-poster-wrapper">
        <img src={movie.posterUrl} alt={`${movie.title} poster`} />
      </div>
      <div className="card-body d-flex flex-column">
        <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
          <h5 className="card-title mb-0 fw-bold">{movie.title}</h5>
          <span className="badge text-bg-warning text-dark">
            <i className="bi bi-star-fill me-1" />
            {movie.score?.toFixed(1)}
          </span>
        </div>

        <div className="text-muted small mb-2">
          <span>{movie.genre}</span> • <span>{movie.duration} min</span> •{' '}
          <span>{movie.rating}</span>
        </div>

        <p className="card-text text-secondary small flex-grow-1">
          {movie.description.length > 105
            ? `${movie.description.slice(0, 102)}...`
            : movie.description}
        </p>

        <Link to={`/movies/${movie._id}`} className="btn btn-danger w-100 mt-2">
          <i className="bi bi-ticket-perforated me-2" />
          Book Tickets
        </Link>
      </div>
    </div>
  );
}
