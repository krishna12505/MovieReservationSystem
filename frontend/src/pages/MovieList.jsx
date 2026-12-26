
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import "./MovieList.css";

function MovieList() {
  const navigate = useNavigate();

  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedCinema, setSelectedCinema] = useState("Dalma Garden Mall");
  const [selectedDate, setSelectedDate] = useState(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today;
  });

  const cinemas = [
    "Dalma Garden Mall",
    "Rio Mall",
    "Mega Mall",
  ];

  useEffect(() => {
    const fetchMovies = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("movies/");
        const data = Array.isArray(response.data)
          ? response.data
          : response.data.results || [];

        console.log("Movies received:", data);
        setMovies(data);
      } catch (err) {
        console.error("Movie fetch error:", err);
        setError(
          err.response?.data?.error ||
          "Unable to load movies. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchMovies();
  }, []);

  const changeDate = (days) => {
    setSelectedDate((previousDate) => {
      const nextDate = new Date(previousDate);
      nextDate.setDate(nextDate.getDate() + days);
      return nextDate;
    });
  };

  const isToday = (date) => {
    const today = new Date();

    return (
      date.getFullYear() === today.getFullYear() &&
      date.getMonth() === today.getMonth() &&
      date.getDate() === today.getDate()
    );
  };

  const isTomorrow = (date) => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    return (
      date.getFullYear() === tomorrow.getFullYear() &&
      date.getMonth() === tomorrow.getMonth() &&
      date.getDate() === tomorrow.getDate()
    );
  };

  const formatSelectedDate = (date) => {
    return date.toLocaleDateString("en-IN", {
      weekday: "long",
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatTime = (time) => {
    if (!time) return "Time unavailable";

    const date = new Date(time);

    if (isNaN(date.getTime())) return time;

    return date.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const formatDuration = (duration) => {
    if (!duration) return "Duration unavailable";
    return `${duration} min`;
  };

  return (
    <div className="cinema-app">
      <header className="cinema-header">
        <div className="cinema-brand">
          <span className="brand-icon">▶</span>
          <span>CineReserve</span>
        </div>

        <nav className="cinema-nav">
          <button onClick={() => navigate("/")}>Movies</button>
          <button onClick={() => navigate("/history")}>
            My Bookings
          </button>
        </nav>

        <div className="header-profile">CR</div>
      </header>

      <main className="movie-page">
        <section className="movie-heading">
          <p className="eyebrow">YOUR CINEMA EXPERIENCE</p>
          <h1>GET THE TICKETS</h1>
          <p className="heading-description">
            Discover movies. Choose your show. Enjoy the experience.
          </p>
        </section>

        <section className="date-selector">
          <button
            className="date-arrow"
            onClick={() => changeDate(-1)}
            aria-label="Previous date"
          >
            ‹
          </button>

          <div className="selected-date">
            <span className="date-label">
              {isToday(selectedDate)
                ? "TODAY"
                : isTomorrow(selectedDate)
                ? "TOMORROW"
                : "SELECTED DATE"}
            </span>

            <strong>{formatSelectedDate(selectedDate)}</strong>
          </div>

          <button
            className="date-arrow"
            onClick={() => changeDate(1)}
            aria-label="Next date"
          >
            ›
          </button>
        </section>

        <section className="cinema-selection">
          {cinemas.map((cinema) => (
            <button
              key={cinema}
              className={`cinema-option ${
                selectedCinema === cinema ? "active" : ""
              }`}
              onClick={() => setSelectedCinema(cinema)}
            >
              {cinema}
            </button>
          ))}
        </section>

        <section className="movies-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">NOW SHOWING</p>
              <h2>Explore Movies</h2>
            </div>

            <span className="movie-count">
              {movies.length} Movies
            </span>
          </div>

          {loading && (
            <div className="movie-message">
              Loading movies...
            </div>
          )}

          {error && (
            <div className="movie-error">{error}</div>
          )}

          {!loading && !error && movies.length === 0 && (
            <div className="movie-message">
              No movies available right now.
            </div>
          )}

          {!loading && !error && movies.length > 0 && (
            <div className="movie-grid">
              {movies.map((movie, index) => (
                <article
                  className="cinema-movie-card"
                  key={movie.id}
                >
                  <div className={`movie-poster poster-${index % 4}`}>
                    {movie.poster_url ? (
                      <img
                        src={movie.poster_url}
                        alt={movie.title}
                        className="movie-poster-image"
                        onLoad={() =>
                          console.log("Poster loaded:", movie.title)
                        }
                        onError={(e) => {
                          console.error(
                            "Poster failed:",
                            movie.poster_url
                          );
                          e.currentTarget.style.display = "none";
                          e.currentTarget.nextElementSibling.style.display =
                            "flex";
                        }}
                      />
                    ) : null}

                    <div
                      className="poster-overlay"
                      style={{
                        display: movie.poster_url ? "none" : "flex",
                      }}
                    >
                      <span className="poster-tag">
                        NOW SHOWING
                      </span>
                      <h3>{movie.title}</h3>
                      <span className="poster-bottom">
                        CINERESERVE
                      </span>
                    </div>
                  </div>

                  <div className="movie-information">
                    <div className="movie-title-row">
                      <h3>{movie.title}</h3>
                      <span className="age-label">U/A</span>
                    </div>

                    <p className="movie-description">
                      {movie.description ||
                        "Experience this movie on the big screen."}
                    </p>

                    <div className="movie-meta">
                      <span>
                        🎬 {formatDuration(movie.duration)}
                      </span>
                      <span>📍 {selectedCinema}</span>
                    </div>

                    <div className="showtime-section">
                      <p>AVAILABLE SHOWTIME</p>

                      <button className="showtime-button active">
                        {formatTime(movie.show_time)}
                      </button>
                    </div>

                    <button
                      className="buy-ticket-button"
                      onClick={() =>
                        navigate(`/movies/${movie.id}/seats`)
                      }
                    >
                      Buy Tickets <span>→</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <footer className="cinema-footer">
          <span>© 2026 CineReserve</span>
          <span>Enjoy Movies. Create Memories.</span>
        </footer>
      </main>
    </div>
  );
}

export default MovieList;
