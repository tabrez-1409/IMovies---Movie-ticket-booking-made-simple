import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api from '../api/client.js';

export default function BookingsPage() {
  const location = useLocation();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState('');
  const [successMsg, setSuccessMsg] = useState(
    location.state?.justBookedCode
      ? `Booking confirmed! Reference code: ${location.state.justBookedCode}`
      : ''
  );

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/bookings/my');
      setBookings(data.bookings || []);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load your bookings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleCancelBooking = async (booking) => {
    const confirmed = window.confirm(
      `Cancel booking ${booking.bookingCode} for "${booking.movie?.title}"?`
    );
    if (!confirmed) return;

    try {
      setCancellingId(booking._id);
      setError('');
      const { data } = await api.patch(`/bookings/${booking._id}/cancel`);
      setBookings((prev) =>
        prev.map((item) => (item._id === booking._id ? data.booking : item))
      );
      setSuccessMsg(`Booking ${booking.bookingCode} has been cancelled and seats released.`);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not cancel booking.');
    } finally {
      setCancellingId('');
    }
  };

  return (
    <div className="container py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h1 className="h3 fw-bold mb-1">My Bookings</h1>
          <p className="text-muted small mb-0">
            View your reserved movie tickets or cancel an upcoming booking.
          </p>
        </div>
        <Link to="/" className="btn btn-outline-danger btn-sm">
          <i className="bi bi-film me-1" />
          Browse Movies
        </Link>
      </div>

      {successMsg && (
        <div className="alert alert-success alert-dismissible fade show" role="alert">
          <i className="bi bi-check-circle-fill me-2" />
          {successMsg}
          <button
            type="button"
            className="btn-close"
            aria-label="Close"
            onClick={() => setSuccessMsg('')}
          />
        </div>
      )}

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-danger" role="status">
            <span className="visually-hidden">Loading bookings...</span>
          </div>
        </div>
      ) : bookings.length === 0 ? (
        <div className="card border-0 shadow-sm">
          <div className="card-body text-center py-5">
            <i className="bi bi-ticket-detailed fs-1 text-muted d-block mb-2" />
            <h5 className="fw-semibold">No bookings yet</h5>
            <p className="text-muted mb-3">
              Pick a movie and reserve your seats to see your tickets here.
            </p>
            <Link to="/" className="btn btn-danger">
              Explore Movies
            </Link>
          </div>
        </div>
      ) : (
        <div className="row g-3">
          {bookings.map((booking) => {
            const isCancelled = booking.status === 'Cancelled';
            return (
              <div key={booking._id} className="col-12">
                <div className="card border-0 shadow-sm">
                  <div className="card-body p-3 p-md-4">
                    <div className="row g-3 align-items-center">
                      <div className="col-auto">
                        <img
                          src={booking.movie?.posterUrl}
                          alt={booking.movie?.title || 'Movie poster'}
                          style={{
                            width: '76px',
                            height: '114px',
                            objectFit: 'cover',
                            borderRadius: '0.5rem',
                          }}
                        />
                      </div>

                      <div className="col">
                        <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                          <span className="badge text-bg-light border text-dark booking-code-pill">
                            {booking.bookingCode}
                          </span>
                          <span
                            className={`badge ${
                              isCancelled ? 'text-bg-secondary' : 'text-bg-success'
                            }`}
                          >
                            {booking.status}
                          </span>
                        </div>

                        <h5 className="fw-bold mb-1">
                          {booking.movie?.title || 'Movie unavailable'}
                        </h5>

                        <div className="text-muted small mb-2">
                          <span className="me-3">
                            <i className="bi bi-geo-alt me-1" />
                            {booking.showtime?.theater}
                          </span>
                          <span className="me-3">
                            <i className="bi bi-calendar3 me-1" />
                            {booking.showtime?.date}
                          </span>
                          <span>
                            <i className="bi bi-clock me-1" />
                            {booking.showtime?.time}
                          </span>
                        </div>

                        <div className="d-flex flex-wrap align-items-center gap-2">
                          <span className="small text-secondary fw-semibold">Seats:</span>
                          {booking.seats.map((seat) => (
                            <span key={seat} className="badge text-bg-dark">
                              {seat}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="col-md-auto text-md-end">
                        <div className="text-muted small">Total Paid</div>
                        <div className="fs-4 fw-bold text-danger mb-2">
                          ${booking.totalPrice.toFixed(2)}
                        </div>
                        {!isCancelled && (
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm"
                            disabled={cancellingId === booking._id}
                            onClick={() => handleCancelBooking(booking)}
                          >
                            {cancellingId === booking._id ? (
                              <>
                                <span className="spinner-border spinner-border-sm me-1" />
                                Cancelling...
                              </>
                            ) : (
                              'Cancel Booking'
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
