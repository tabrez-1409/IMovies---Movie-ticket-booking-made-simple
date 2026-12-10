import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import api from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function SeatSelectionPage() {
  const { showtimeId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const [showtime, setShowtime] = useState(null);
  const [bookedSeats, setBookedSeats] = useState([]);
  const [holdsBySocket, setHoldsBySocket] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [socketConnected, setSocketConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [liveNotice, setLiveNotice] = useState('');

  const socketRef = useRef(null);

  useEffect(() => {
    const fetchShowtime = async () => {
      try {
        setLoading(true);
        const { data } = await api.get(`/showtimes/${showtimeId}`);
        setShowtime(data.showtime);
        setBookedSeats(data.showtime.bookedSeats || []);
        setError('');
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load showtime seats.');
      } finally {
        setLoading(false);
      }
    };
    fetchShowtime();
  }, [showtimeId]);

  useEffect(() => {
    const socket = io('/', {
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setSocketConnected(true);
      socket.emit('joinShowtime', showtimeId);
    });

    socket.on('disconnect', () => {
      setSocketConnected(false);
    });

    socket.on('bookedSeatsUpdate', ({ showtimeId: updatedId, bookedSeats: nextBooked }) => {
      if (updatedId !== showtimeId) return;
      setBookedSeats(nextBooked);
      setSelectedSeats((prev) => {
        const conflicted = prev.filter((seat) => nextBooked.includes(seat));
        if (conflicted.length > 0) {
          setLiveNotice(
            `Seat(s) ${conflicted.join(', ')} were just booked by another user and removed from your selection.`
          );
        }
        return prev.filter((seat) => !nextBooked.includes(seat));
      });
    });

    socket.on('heldSeatsUpdate', ({ showtimeId: updatedId, holds }) => {
      if (updatedId !== showtimeId) return;
      setHoldsBySocket(holds || []);
    });

    return () => {
      socket.emit('leaveShowtime', showtimeId);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [showtimeId]);

  // Sync current user's temporary seat selection to other connected clients
  useEffect(() => {
    if (socketRef.current && socketConnected) {
      socketRef.current.emit('updateHeldSeats', {
        showtimeId,
        seats: selectedSeats,
      });
    }
  }, [selectedSeats, showtimeId, socketConnected]);

  const heldByOthersSet = useMemo(() => {
    const mySocketId = socketRef.current?.id;
    const set = new Set();
    holdsBySocket.forEach((entry) => {
      if (entry.socketId !== mySocketId && Array.isArray(entry.seats)) {
        entry.seats.forEach((seat) => set.add(seat));
      }
    });
    return set;
  }, [holdsBySocket]);

  const bookedSet = useMemo(() => new Set(bookedSeats), [bookedSeats]);

  const rowsLayout = useMemo(() => {
    if (!showtime) return [];
    const rows = [];
    for (let r = 0; r < showtime.rows; r += 1) {
      const rowLetter = String.fromCharCode(65 + r);
      const seats = [];
      for (let s = 1; s <= showtime.seatsPerRow; s += 1) {
        seats.push(`${rowLetter}${s}`);
      }
      rows.push({ rowLetter, seats });
    }
    return rows;
  }, [showtime]);

  const toggleSeat = (seatId) => {
    if (bookedSet.has(seatId) || heldByOthersSet.has(seatId)) return;
    setLiveNotice('');
    setError('');
    setSelectedSeats((prev) => {
      if (prev.includes(seatId)) {
        return prev.filter((s) => s !== seatId);
      }
      if (prev.length >= 10) {
        setError('You can select up to 10 seats per booking.');
        return prev;
      }
      return [...prev, seatId].sort();
    });
  };

  const handleConfirmBooking = async () => {
    if (selectedSeats.length === 0) return;

    if (!user) {
      navigate('/login', { state: { from: location } });
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      const { data } = await api.post('/bookings', {
        showtimeId,
        seats: selectedSeats,
      });

      if (socketRef.current) {
        socketRef.current.emit('updateHeldSeats', { showtimeId, seats: [] });
      }

      navigate('/bookings', {
        state: {
          justBookedCode: data.booking.bookingCode,
        },
      });
    } catch (err) {
      const serverData = err.response?.data;
      if (Array.isArray(serverData?.bookedSeats)) {
        setBookedSeats(serverData.bookedSeats);
        setSelectedSeats((prev) => prev.filter((s) => !serverData.bookedSeats.includes(s)));
      }
      setError(serverData?.message || 'Could not complete booking. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-danger" role="status">
          <span className="visually-hidden">Loading seats...</span>
        </div>
      </div>
    );
  }

  if (!showtime) {
    return (
      <div className="container py-5">
        <div className="alert alert-danger">{error || 'Showtime not found.'}</div>
        <Link to="/" className="btn btn-outline-secondary">
          Back to Movies
        </Link>
      </div>
    );
  }

  const totalSeats = showtime.rows * showtime.seatsPerRow;
  const availableCount = Math.max(0, totalSeats - bookedSeats.length);
  const totalPrice = (selectedSeats.length * showtime.price).toFixed(2);
  const midAisle = Math.floor(showtime.seatsPerRow / 2);

  return (
    <div className="container py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <Link
            to={`/movies/${showtime.movie._id}`}
            className="text-decoration-none text-danger small fw-semibold"
          >
            <i className="bi bi-arrow-left me-1" />
            Back to Showtimes
          </Link>
          <h1 className="h3 fw-bold mt-1 mb-0">{showtime.movie.title}</h1>
          <div className="text-muted small">
            {showtime.theater} • {showtime.date} at {showtime.time} • $
            {showtime.price.toFixed(2)} / seat
          </div>
        </div>

        <span
          className={`badge rounded-pill ${
            socketConnected ? 'text-bg-success' : 'text-bg-secondary'
          }`}
        >
          <i className="bi bi-broadcast me-1" />
          {socketConnected ? 'Live Seat Availability' : 'Connecting...'}
        </span>
      </div>

      {liveNotice && (
        <div className="alert alert-warning alert-dismissible fade show" role="alert">
          <i className="bi bi-exclamation-triangle me-2" />
          {liveNotice}
          <button
            type="button"
            className="btn-close"
            aria-label="Close"
            onClick={() => setLiveNotice('')}
          />
        </div>
      )}

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <div className="row g-4">
        {/* Interactive Seat Map */}
        <div className="col-lg-8">
          <div className="card border-0 shadow-sm">
            <div className="card-body p-4">
              <div className="text-center mb-4">
                <div className="cinema-screen" />
                <div className="text-uppercase text-muted small fw-semibold">Screen This Way</div>
              </div>

              <div className="seat-grid-scroll mb-4">
                {rowsLayout.map(({ rowLetter, seats }) => (
                  <div key={rowLetter} className="seat-row">
                    <span className="seat-row-label">{rowLetter}</span>
                    {seats.map((seatId, idx) => {
                      const isBooked = bookedSet.has(seatId);
                      const isHeld = !isBooked && heldByOthersSet.has(seatId);
                      const isSelected = selectedSeats.includes(seatId);
                      const aisleClass = idx + 1 === midAisle ? 'seat-aisle-gap' : '';

                      let stateClass = '';
                      let title = `Seat ${seatId} - Available`;
                      if (isBooked) {
                        stateClass = 'seat-booked';
                        title = `Seat ${seatId} - Booked`;
                      } else if (isHeld) {
                        stateClass = 'seat-held';
                        title = `Seat ${seatId} - Held by another viewer`;
                      } else if (isSelected) {
                        stateClass = 'seat-selected';
                        title = `Seat ${seatId} - Selected`;
                      }

                      return (
                        <button
                          key={seatId}
                          type="button"
                          title={title}
                          disabled={isBooked || isHeld}
                          onClick={() => toggleSeat(seatId)}
                          className={`seat-btn ${stateClass} ${aisleClass}`}
                        >
                          {idx + 1}
                        </button>
                      );
                    })}
                    <span className="seat-row-label">{rowLetter}</span>
                  </div>
                ))}
              </div>

              {/* Legend */}
              <div className="d-flex flex-wrap justify-content-center gap-4 pt-3 border-top small text-secondary">
                <div className="d-flex align-items-center gap-2">
                  <span className="seat-legend-box bg-white" />
                  <span>Available ({availableCount})</span>
                </div>
                <div className="d-flex align-items-center gap-2">
                  <span
                    className="seat-legend-box"
                    style={{ backgroundColor: '#198754', borderColor: '#157347' }}
                  />
                  <span>Selected ({selectedSeats.length})</span>
                </div>
                <div className="d-flex align-items-center gap-2">
                  <span
                    className="seat-legend-box"
                    style={{ backgroundColor: '#fef3c7', borderColor: '#f59e0b' }}
                  />
                  <span>Held Live</span>
                </div>
                <div className="d-flex align-items-center gap-2">
                  <span
                    className="seat-legend-box"
                    style={{ backgroundColor: '#cbd5e1', borderColor: '#94a3b8' }}
                  />
                  <span>Booked ({bookedSeats.length})</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Booking Summary */}
        <div className="col-lg-4">
          <div className="card border-0 shadow-sm sticky-top" style={{ top: '5rem' }}>
            <div className="card-body p-4">
              <h4 className="h5 fw-bold mb-3">Booking Summary</h4>

              <div className="mb-3 pb-3 border-bottom small">
                <div className="d-flex justify-content-between mb-1">
                  <span className="text-muted">Movie</span>
                  <span className="fw-semibold text-end">{showtime.movie.title}</span>
                </div>
                <div className="d-flex justify-content-between mb-1">
                  <span className="text-muted">Theater</span>
                  <span className="fw-semibold text-end">{showtime.theater}</span>
                </div>
                <div className="d-flex justify-content-between mb-1">
                  <span className="text-muted">Date & Time</span>
                  <span className="fw-semibold">
                    {showtime.date} • {showtime.time}
                  </span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-muted">Ticket Price</span>
                  <span className="fw-semibold">${showtime.price.toFixed(2)}</span>
                </div>
              </div>

              <div className="mb-3">
                <div className="text-muted small mb-2">Selected Seats</div>
                {selectedSeats.length === 0 ? (
                  <div className="text-secondary small fst-italic">
                    Click available seats on the map to select them.
                  </div>
                ) : (
                  <div className="d-flex flex-wrap gap-1">
                    {selectedSeats.map((seat) => (
                      <span key={seat} className="badge text-bg-success">
                        {seat}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="d-flex justify-content-between align-items-center py-3 border-top border-bottom mb-3">
                <span className="fw-semibold">Total ({selectedSeats.length} tickets)</span>
                <span className="fs-4 fw-bold text-danger">${totalPrice}</span>
              </div>

              <button
                type="button"
                className="btn btn-danger btn-lg w-100"
                disabled={selectedSeats.length === 0 || submitting}
                onClick={handleConfirmBooking}
              >
                {submitting ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" />
                    Confirming...
                  </>
                ) : user ? (
                  'Confirm Booking'
                ) : (
                  'Login to Book'
                )}
              </button>

              {!user && (
                <p className="text-muted small text-center mt-2 mb-0">
                  You will be asked to sign in before finalizing your tickets.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
