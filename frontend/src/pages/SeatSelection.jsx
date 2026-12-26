
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../services/api";
import "./SeatSelection.css";

const SEAT_PRICE = 150;
const MAX_SEATS = 6;
const ROWS = 4;
const SEATS_PER_ROW = 5;

function SeatSelection() {
  const { movieId } = useParams();
  const navigate = useNavigate();

  const [movie, setMovie] = useState(null);
  const [seats, setSeats] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchMovieAndSeats = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("movies/");
        const movieList = Array.isArray(response.data)
          ? response.data
          : response.data.results || [];

        const selectedMovie = movieList.find(
          (item) => String(item.id) === String(movieId)
        );

        if (!selectedMovie) {
          setError("Movie not found.");
          return;
        }

        setMovie(selectedMovie);

        let allSeats = selectedMovie.seats;

        if (!Array.isArray(allSeats) || allSeats.length === 0) {
          const availableResponse = await api.get(
            `movies/${movieId}/available-seats/`
          );

          allSeats = availableResponse.data.available_seats || [];
        }

        const sortedSeats = [...allSeats].sort((a, b) => {
          const numberA = Number(
            a.seat_number?.match(/\d+/)?.[0] || 0
          );
          const numberB = Number(
            b.seat_number?.match(/\d+/)?.[0] || 0
          );

          return numberA - numberB;
        });

        setSeats(sortedSeats);
      } catch (err) {
        console.error("Seat loading error:", err);
        setError(
          err.response?.data?.detail ||
          "Unable to load cinema seats. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchMovieAndSeats();
  }, [movieId]);

  const toggleSeat = (seat) => {
    if (seat.is_booked) return;

    setSelectedSeats((previous) => {
      if (previous.includes(seat.id)) {
        return previous.filter((id) => id !== seat.id);
      }

      if (previous.length >= MAX_SEATS) {
        alert("You can select a maximum of 6 seats.");
        return previous;
      }

      return [...previous, seat.id];
    });
  };

  const originalAmount = selectedSeats.length * SEAT_PRICE;

  const discount =
    selectedSeats.length >= 4 ? originalAmount * 0.15 : 0;

  const finalAmount = originalAmount - discount;

  const selectedSeatNames = selectedSeats.map((id) => {
    return seats.find((seat) => seat.id === id)?.seat_number;
  }).filter(Boolean);

  const proceedToBooking = () => {
    if (selectedSeats.length === 0) {
      alert("Please select at least one seat.");
      return;
    }

    navigate(`/movies/${movieId}/confirm`, {
      state: {
        seatIds: selectedSeats,
        amount: finalAmount,
      },
    });
  };

  const formatDate = (value) => {
    if (!value) return "Not available";

    return new Date(value).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatTime = (value) => {
    if (!value) return "Not available";

    return new Date(value).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Four rows, five seats in each row.
  const seatRows = Array.from({ length: ROWS }, (_, index) =>
    seats.slice(
      index * SEATS_PER_ROW,
      (index + 1) * SEATS_PER_ROW
    )
  );

  const availableCount = seats.filter(
    (seat) => !seat.is_booked
  ).length;

  const bookedCount = seats.filter(
    (seat) => seat.is_booked
  ).length;

  if (loading) {
    return (
      <div className="seat-loading">
        <div className="seat-loader"></div>
        <p>Preparing your cinema...</p>
      </div>
    );
  }

  if (error || !movie) {
    return (
      <div className="seat-error">
        <h2>{error || "Movie not found."}</h2>
        <button onClick={() => navigate("/")}>
          Back to Movies
        </button>
      </div>
    );
  }

  return (
    <div className="seat-app">

      {/* Sidebar */}
      <aside className="seat-sidebar">
        <div className="sidebar-logo">
          <span>▶</span> CineReserve
        </div>

        <p className="sidebar-label">MAIN MENU</p>

        <button onClick={() => navigate("/")}>
          <span>▦</span> Dashboard
        </button>

        <button onClick={() => navigate("/history")}>
          <span>▣</span> My Bookings
        </button>

        <button
          className="sidebar-active"
          onClick={() => navigate("/")}
        >
          <span>🎬</span> Movies
        </button>

        <div className="sidebar-bottom">
          <div className="sidebar-help-icon">?</div>
          <strong>Need help?</strong>
          <p>Enjoy your movie experience!</p>
        </div>
      </aside>

      {/* Main content */}
      <main className="seat-main">

        <header className="seat-topbar">
          <div>
            <p className="seat-breadcrumb">
              CINERESERVE / MOVIES / SEATS
            </p>
            <h1>Select Your Seats</h1>
          </div>

          <div className="seat-user">CR</div>
        </header>

        {/* Movie information */}
        <section className="seat-movie-info">

          <div className="seat-movie-poster">
            <span>NOW SHOWING</span>
            <strong>{movie.title}</strong>
            <small>CINERESERVE</small>
          </div>

          <div className="seat-movie-details">
            <span className="movie-status">
              ● AVAILABLE FOR BOOKING
            </span>

            <h2>{movie.title}</h2>

            <p className="seat-genres">
              {movie.description || "Cinema Movie Experience"}
            </p>

            <div className="seat-detail-grid">
              <div>
                <span>📅 DATE</span>
                <strong>{formatDate(movie.show_time)}</strong>
              </div>

              <div>
                <span>◷ SHOW TIME</span>
                <strong>{formatTime(movie.show_time)}</strong>
              </div>

              <div>
                <span>🎬 MOVIE ID</span>
                <strong>#{movie.id}</strong>
              </div>

              <div>
                <span>🎟 TICKET PRICE</span>
                <strong>₹150 / seat</strong>
              </div>
            </div>
          </div>
        </section>

        {/* Seat selection */}
        <section className="seat-layout-card">

          <div className="seat-section-heading">
            <div>
              <p className="seat-breadcrumb">HALL 2</p>
              <h2>Choose Your Seats</h2>
              <p className="seat-subtitle">
                Select your preferred seats for the movie.
              </p>
            </div>

            <span className="hall-label">
              20 SEATS
            </span>
          </div>

          {/* Screen */}
          <div className="screen-area">
            <div className="screen-light"></div>
            <div className="cinema-screen">
              SCREEN
            </div>
          </div>

          {/* Seat grid */}
          <div className="seat-layout">

            {seatRows.map((rowSeats, rowIndex) => (
              <div className="seat-row" key={rowIndex}>

                <span className="row-label">
                  {String.fromCharCode(65 + rowIndex)}
                </span>

                <div className="seat-group">
                  {rowSeats.slice(0, 2).map((seat) => {
                    const isSelected = selectedSeats.includes(seat.id);

                    return (
                      <button
                        key={seat.id}
                        disabled={seat.is_booked}
                        onClick={() => toggleSeat(seat)}
                        className={`seat-button ${
                          seat.is_booked
                            ? "booked"
                            : isSelected
                            ? "selected"
                            : "available"
                        }`}
                        title={`${seat.seat_number} ${
                          seat.is_booked ? "Booked" : "Available"
                        }`}
                      >
                        {seat.seat_number}
                      </button>
                    );
                  })}
                </div>

                <div className="seat-group">
                  {rowSeats.slice(2, 5).map((seat) => {
                    const isSelected = selectedSeats.includes(seat.id);

                    return (
                      <button
                        key={seat.id}
                        disabled={seat.is_booked}
                        onClick={() => toggleSeat(seat)}
                        className={`seat-button ${
                          seat.is_booked
                            ? "booked"
                            : isSelected
                            ? "selected"
                            : "available"
                        }`}
                        title={`${seat.seat_number} ${
                          seat.is_booked ? "Booked" : "Available"
                        }`}
                      >
                        {seat.seat_number}
                      </button>
                    );
                  })}
                </div>

                <span className="row-label row-end">
                  {String.fromCharCode(65 + rowIndex)}
                </span>

              </div>
            ))}

          </div>

          {/* Seat legend */}
          <div className="seat-legend">
            <span>
              <i className="legend-dot available-dot"></i>
              Available ({availableCount})
            </span>

            <span>
              <i className="legend-dot selected-dot"></i>
              Selected ({selectedSeats.length})
            </span>

            <span>
              <i className="legend-dot booked-dot"></i>
              Booked ({bookedCount})
            </span>
          </div>

          <p className="seat-note">
            Maximum 6 seats per booking · 15% discount on 4 or more seats
          </p>

        </section>

        {/* Payment summary */}
        <section className="seat-payment-card">

          <div className="seat-payment-info">

            <div>
              <span>SELECTED SEATS</span>
              <strong>
                {selectedSeatNames.length
                  ? selectedSeatNames.join(", ")
                  : "No seats selected"}
              </strong>
            </div>

            <div>
              <span>SEAT COUNT</span>
              <strong>{selectedSeats.length} / {MAX_SEATS}</strong>
            </div>

            <div>
              <span>TICKET PRICE</span>
              <strong>₹{originalAmount.toFixed(2)}</strong>
            </div>

            {discount > 0 && (
              <div>
                <span>DISCOUNT (15%)</span>
                <strong className="discount-text">
                  -₹{discount.toFixed(2)}
                </strong>
              </div>
            )}

          </div>

          <div className="seat-total">
            <div>
              <span>TOTAL AMOUNT</span>
              <strong>₹{finalAmount.toFixed(2)}</strong>
            </div>

            <button
              className="proceed-button"
              onClick={proceedToBooking}
              disabled={selectedSeats.length === 0}
            >
              Proceed to Booking →
            </button>
          </div>

        </section>

      </main>
    </div>
  );
}

export default SeatSelection;
