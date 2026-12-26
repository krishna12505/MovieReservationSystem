
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import "./BookingHistory.css";

const GUEST_BOOKINGS_KEY = "cineReserveGuestBookings";

function BookingHistory() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancellingId, setCancellingId] = useState(null);

  const getSavedGuestBookings = () => {
    try {
      const saved = JSON.parse(
        localStorage.getItem(GUEST_BOOKINGS_KEY) || "[]"
      );
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  };

  const fetchBookings = async () => {
    try {
      setLoading(true);
      setError("");

      const savedBookings = getSavedGuestBookings();

      if (savedBookings.length === 0) {
        setBookings([]);
        return;
      }

      const results = await Promise.allSettled(
        savedBookings.map(async (saved) => {
          const response = await api.get(`bookings/${saved.id}/`, {
            headers: {
              "X-Booking-Token": saved.access_token,
            },
          });

          return {
            ...response.data,
            access_token: saved.access_token,
          };
        })
      );

      const successfulBookings = results
        .filter((result) => result.status === "fulfilled")
        .map((result) => result.value);

      setBookings(successfulBookings);

      if (successfulBookings.length === 0 && results.length > 0) {
        setError(
          "Unable to retrieve your saved bookings. Please check your booking access details."
        );
      } else if (successfulBookings.length < results.length) {
        setError("Some saved bookings could not be retrieved.");
      }
    } catch (err) {
      console.error("Booking history error:", err);
      setError("Unable to load your booking history.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleCancel = async (booking) => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this booking?"
    );

    if (!confirmed) return;

    try {
      setCancellingId(booking.id);

      await api.post(
        `bookings/${booking.id}/cancel/`,
        {},
        {
          headers: {
            "X-Booking-Token": booking.access_token,
          },
        }
      );

      await fetchBookings();
      alert("Booking cancelled successfully. Seats are now available.");
    } catch (err) {
      console.error("Cancellation error:", err);
      alert(
        err.response?.data?.error ||
        "Unable to cancel this booking."
      );
    } finally {
      setCancellingId(null);
    }
  };

  const getSeatNumbers = (booking) =>
    booking.booking_seats
      ?.map((item) => item.seat_number)
      .join(", ") || "Not available";

  if (loading) {
    return (
      <div className="history-message">
        Loading your bookings...
      </div>
    );
  }

  return (
    <div className="history-page">
      <header className="history-header">
        <Link to="/" className="history-logo">
          CineReserve
        </Link>
        <Link to="/" className="back-home">
          Back to Movies
        </Link>
      </header>

      <main className="history-container">
        <div className="history-heading">
          <div>
            <p className="history-subtitle">YOUR BOOKINGS</p>
            <h1>Booking History</h1>
            <p>View and manage your movie reservations.</p>
          </div>

          <span className="booking-count">
            {bookings.length} Bookings
          </span>
        </div>

        {error && <div className="history-error">{error}</div>}

        {!error && bookings.length === 0 && (
          <div className="empty-bookings">
            <h2>No bookings yet</h2>
            <p>Your movie reservations will appear here.</p>
            <Link to="/" className="browse-movies">
              Explore Movies
            </Link>
          </div>
        )}

        <div className="booking-list">
          {bookings.map((booking) => (
            <article className="booking-card" key={booking.id}>
              <div className="booking-card-top">
                <div>
                  <span className="booking-label">BOOKING ID</span>
                  <h2>#{booking.id}</h2>
                </div>

                <span
                  className={`booking-status ${
                    booking.status === "CONFIRMED"
                      ? "status-confirmed"
                      : "status-cancelled"
                  }`}
                >
                  {booking.status}
                </span>
              </div>

              <div className="booking-details">
                <div>
                  <span className="booking-label">MOVIE</span>
                  <strong>
                    {booking.movie_title || `Movie #${booking.movie}`}
                  </strong>
                </div>

                <div>
                  <span className="booking-label">SEATS</span>
                  <strong>{getSeatNumbers(booking)}</strong>
                </div>

                <div>
                  <span className="booking-label">TOTAL SEATS</span>
                  <strong>{booking.total_seats}</strong>
                </div>

                <div>
                  <span className="booking-label">AMOUNT</span>
                  <strong>
                    ₹{Number(booking.total_amount).toFixed(2)}
                  </strong>
                </div>

                <div>
                  <span className="booking-label">BOOKED ON</span>
                  <strong>
                    {new Date(booking.created_at).toLocaleString("en-IN")}
                  </strong>
                </div>
              </div>

              {booking.status === "CONFIRMED" && (
                <div className="booking-actions">
                  <button
                    className="cancel-booking"
                    onClick={() => handleCancel(booking)}
                    disabled={cancellingId === booking.id}
                  >
                    {cancellingId === booking.id
                      ? "Cancelling..."
                      : "Cancel Booking"}
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}

export default BookingHistory;
