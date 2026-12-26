
import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import api from "../services/api";
import "./BookingConfirmation.css";

const GUEST_BOOKINGS_KEY = "cineReserveGuestBookings";

function saveGuestBooking(booking, accessToken) {
  if (!booking?.id || !accessToken) {
    return;
  }

  try {
    const savedBookings = JSON.parse(
      localStorage.getItem(GUEST_BOOKINGS_KEY) || "[]"
    );

    const updatedBookings = savedBookings.filter(
      (item) => Number(item.id) !== Number(booking.id)
    );

    updatedBookings.unshift({
      id: booking.id,
      access_token: accessToken,
    });

    localStorage.setItem(
      GUEST_BOOKINGS_KEY,
      JSON.stringify(updatedBookings)
    );
  } catch (error) {
    console.error("Unable to save guest booking:", error);
  }
}

function BookingConfirmation() {
  const { movieId } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();

  const [movie, setMovie] = useState(null);
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Reuse the same key when retrying the same booking.
  const [idempotencyKey] = useState(() => crypto.randomUUID());

  useEffect(() => {
    api.get("movies/")
      .then((response) => {
        const list = Array.isArray(response.data)
          ? response.data
          : response.data.results || [];

        setMovie(
          list.find((item) => String(item.id) === String(movieId))
        );
      })
      .catch(() => setMovie(null));
  }, [movieId]);

  if (!state?.seatIds?.length && !booking) {
    return (
      <div className="confirmation-error">
        <h2>No booking information found.</h2>
        <button onClick={() => navigate("/")}>
          Back to Movies
        </button>
      </div>
    );
  }

  const seatNames = booking?.booking_seats?.length
    ? booking.booking_seats.map((item) => item.seat_number)
    : [];

  const seatCount =
    booking?.total_seats || state?.seatIds?.length || 0;

  const originalAmount = seatCount * 150;
  const discount = seatCount >= 4 ? originalAmount * 0.15 : 0;

  const confirmBooking = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.post(
        "bookings/create/",
        {
          movie_id: Number(movieId),
          seat_ids: state.seatIds,
        },
        {
          headers: {
            "Idempotency-Key": idempotencyKey,
          },
        }
      );

      const createdBooking = response.data.booking;
      const accessToken = response.data.access_token;

      // Save the guest booking credentials locally.
      if (accessToken) {
        saveGuestBooking(createdBooking, accessToken);
      }

      setBooking(createdBooking);
    } catch (err) {
      const data = err.response?.data;

      setError(
        data?.detail ||
        data?.error ||
        (Array.isArray(data)
          ? data.join(", ")
          : typeof data === "object"
            ? JSON.stringify(data)
            : data) ||
        "Booking failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  if (booking) {
    return (
      <div className="confirmation-page">
        <header className="confirmation-header">
          <div className="confirmation-brand">
            ▶ CineReserve
          </div>
          <button onClick={() => navigate("/")}>
            Home
          </button>
        </header>

        <main className="ticket-container">
          <div className="ticket-success">
            <div className="success-icon">✓</div>
            <p className="success-label">
              BOOKING SUCCESSFUL
            </p>
            <h1>Your Booking Is Confirmed!</h1>
            <p>
              Your movie experience is waiting for you.
            </p>
          </div>

          <section className="ticket-card">
            <div className="ticket-card-heading">
              <div>
                <span>CINERESERVE</span>
                <h2>Booking Confirmation</h2>
              </div>
              <span className="confirmed-badge">
                {booking.status}
              </span>
            </div>

            <div className="ticket-movie">
              <div className="ticket-poster">
                {movie?.title || "MOVIE"}
              </div>

              <div>
                <h2>
                  {movie?.title || `Movie #${movieId}`}
                </h2>
                <p>Cinema Movie Experience</p>
                <p>
                  Show:{" "}
                  {movie?.show_time
                    ? new Date(
                        movie.show_time
                      ).toLocaleString()
                    : "As scheduled"}
                </p>
              </div>
            </div>

            <div className="ticket-divider" />

            <div className="ticket-details">
              <div>
                <span>BOOKING ID</span>
                <strong>#{booking.id}</strong>
              </div>

              <div>
                <span>STATUS</span>
                <strong className="confirmed-text">
                  {booking.status}
                </strong>
              </div>

              <div>
                <span>SEATS</span>
                <strong>
                  {seatNames.length
                    ? seatNames.join(", ")
                    : `${booking.total_seats} seats`}
                </strong>
              </div>

              <div>
                <span>TOTAL SEATS</span>
                <strong>{booking.total_seats}</strong>
              </div>
            </div>

            <div className="ticket-divider" />

            <div className="ticket-price-row">
              <span>Ticket Price</span>
              <strong>
                ₹{originalAmount.toFixed(2)}
              </strong>
            </div>

            <div className="ticket-price-row">
              <span>Discount (15%)</span>
              <strong className="confirmed-text">
                -₹{discount.toFixed(2)}
              </strong>
            </div>

            <div className="ticket-total">
              <span>FINAL AMOUNT</span>
              <strong>
                ₹{Number(booking.total_amount).toFixed(2)}
              </strong>
            </div>

            <div className="ticket-footer">
              <span>
                Thank you for booking with CineReserve!
              </span>
              <span>
                Booking date:{" "}
                {new Date(
                  booking.created_at
                ).toLocaleString()}
              </span>
            </div>
          </section>

          <div className="confirmation-actions">
            <button onClick={() => navigate("/history")}>
              View My Bookings
            </button>

            <button
              className="secondary-action"
              onClick={() => navigate("/")}
            >
              Explore More Movies
            </button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="confirmation-page">
      <header className="confirmation-header">
        <div className="confirmation-brand">
          ▶ CineReserve
        </div>
        <button onClick={() => navigate(-1)}>
          ← Back
        </button>
      </header>

      <main className="confirm-summary">
        <p className="success-label">ALMOST THERE</p>
        <h1>Confirm Your Booking</h1>
        <p className="confirm-subtitle">
          Review your selection before confirming.
        </p>

        <section className="confirm-summary-card">
          <h2>{movie?.title || `Movie #${movieId}`}</h2>

          <p>Movie ID: {movieId}</p>

          <p>
            Show time:{" "}
            {movie?.show_time
              ? new Date(movie.show_time).toLocaleString()
              : "As scheduled"}
          </p>

          <div className="ticket-divider" />

          <p>Selected Seats: {seatCount}</p>
          <p>Ticket Price: ₹{originalAmount.toFixed(2)}</p>
          <p>Discount: -₹{discount.toFixed(2)}</p>

          <div className="ticket-total">
            <span>FINAL AMOUNT</span>
            <strong>
              ₹{Number(state.amount).toFixed(2)}
            </strong>
          </div>

          {error && (
            <p className="booking-error">{error}</p>
          )}

          <button
            className="confirm-booking-button"
            disabled={loading}
            onClick={confirmBooking}
          >
            {loading ? "Processing..." : "Confirm Booking"}
          </button>
        </section>
      </main>
    </div>
  );
}

export default BookingConfirmation;
