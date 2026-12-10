import { useEffect, useMemo, useState } from 'react';
import api from '../api/client.js';
import MovieCard from '../components/MovieCard.jsx';

export default function HomePage() {
  const [movies, setMovies] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchMovies = async () => {
      try {
        setLoading(true);
        const { data } = await api.get('/movies');
        setMovies(data.movies || []);
        setError('');
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load movies. Please try again.');
      } finally {
        setLoading(false);
      }
    };
    fetchMovies();
  }, []);

  const genres = useMemo(() => {
    const unique = new Set(movies.map((m) => m.genre));
    return ['All', ...Array.from(unique)];
  }, [movies]);

  const filteredMovies = useMemo(() => {
    const term = search.trim().toLowerCase();
    return movies.filter((movie) => {
      const matchesGenre = selectedGenre === 'All' || movie.genre === selectedGenre;
      const matchesSearch =
        !term ||
        movie.title.toLowerCase().includes(term) ||
        movie.description.toLowerCase().includes(term) ||
        movie.cast?.some((actor) => actor.toLowerCase().includes(term));
      return matchesGenre && matchesSearch;
    });
  }, [movies, search, selectedGenre]);

  return (
    <div className="container py-4">
      <div className="imovies-hero p-4 p-md-5 mb-4 shadow-sm">
        <div className="row align-items-center g-4">
          <div className="col-lg-8">
            <span className="badge text-bg-danger mb-2">Now Showing</span>
            <h1 className="display-5 fw-bold mb-2">Book Your Cinema Experience</h1>
            <p className="lead text-light opacity-75 mb-0">
              Browse the latest releases, pick your preferred showtime, and reserve seats in real
              time with IMovies.
            </p>
          </div>
          <div className="col-lg-4">
            <div className="input-group input-group-lg">
              <span className="input-group-text bg-white border-0">
                <i className="bi bi-search text-secondary" />
              </span>
              <input
                type="search"
                className="form-control border-0"
                placeholder="Search movies or cast..."
                aria-label="Search movies"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Genre Filters */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div className="d-flex flex-wrap gap-2">
          {genres.map((genre) => (
            <button
              key={genre}
              type="button"
              className={`btn btn-sm ${
                selectedGenre === genre ? 'btn-danger' : 'btn-outline-secondary'
              }`}
              onClick={() => setSelectedGenre(genre)}
            >
              {genre}
            </button>
          ))}
        </div>
        <span className="text-muted small">
          Showing <strong>{filteredMovies.length}</strong> movie
          {filteredMovies.length === 1 ? '' : 's'}
        </span>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-danger" role="status">
            <span className="visually-hidden">Loading movies...</span>
          </div>
        </div>
      ) : filteredMovies.length === 0 ? (
        <div className="text-center py-5 bg-white rounded-3 border">
          <i className="bi bi-camera-reels fs-1 text-muted d-block mb-2" />
          <h5 className="fw-semibold">No movies match your filters</h5>
          <p className="text-muted mb-3">Try clearing the search bar or choosing another genre.</p>
          <button
            type="button"
            className="btn btn-outline-danger btn-sm"
            onClick={() => {
              setSearch('');
              setSelectedGenre('All');
            }}
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="row row-cols-1 row-cols-sm-2 row-cols-md-3 row-cols-lg-4 g-4">
          {filteredMovies.map((movie) => (
            <div key={movie._id} className="col">
              <MovieCard movie={movie} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
