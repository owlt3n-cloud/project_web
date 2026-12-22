require("dotenv").config();

const path = require("path");
const express = require("express");
const { spawn } = require("child_process");
const pool = require("./database/db");

const app = express();
const PORT = Number(process.env.PORT) || 3000;

const ALLOWED_CATEGORIES = {
  action: "Action",
  drama: "Drama",
  "sci-fi": "Sci-Fi",
  animation: "Animation"
};
const ALLOWED_MOODS = ["thrilling", "emotional", "light"];
const ALLOWED_STYLES = ["futuristic", "real", "animated"];

const MOVIE_COLUMNS = `
  id,
  name,
  year,
  category,
  category_label AS "categoryLabel",
  director,
  duration,
  duration_minutes AS "durationMinutes",
  rating,
  mood,
  style,
  price,
  image,
  description
`;

const BOOKING_COLUMNS = `
  id,
  full_name AS "fullName",
  email,
  phone,
  movie_name AS "movieName",
  TO_CHAR(screening_date, 'YYYY-MM-DD') AS "screeningDate",
  tickets_count AS "ticketsCount",
  note,
  created_at AS "createdAt"
`;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.use((err, _req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ error: "Invalid JSON request body." });
  }
  return next(err);
});

function getLocalTodayString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isValidIsoDate(dateText) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateText)) {
    return false;
  }
  const [year, month, day] = dateText.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

function isSafeImagePath(imageText) {
  if (imageText === "") {
    return true;
  }
  if (/^https?:\/\/\S+$/i.test(imageText)) {
    return true;
  }
  return /^images\/[a-zA-Z0-9._/-]+$/.test(imageText) && !imageText.includes("..");
}

function validateMovieInput(body) {
  if (!body || typeof body !== "object") {
    return { error: "Request body is required." };
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (name === "" || name.length > 150) {
    return { error: "Name is required (max 150 characters)." };
  }

  const category = typeof body.category === "string" ? body.category.trim().toLowerCase() : "";
  if (!Object.prototype.hasOwnProperty.call(ALLOWED_CATEGORIES, category)) {
    return { error: "Category must be one of: action, drama, sci-fi, animation." };
  }

  const categoryLabelRaw = typeof body.categoryLabel === "string" ? body.categoryLabel.trim() : "";
  const categoryLabel = categoryLabelRaw !== "" ? categoryLabelRaw.slice(0, 50) : ALLOWED_CATEGORIES[category];

  const price = Number(body.price);
  if (!Number.isInteger(price) || price <= 0) {
    return { error: "Price must be a positive whole number." };
  }

  const yearRaw = body.year === undefined || body.year === "" ? new Date().getFullYear() : Number(body.year);
  if (!Number.isInteger(yearRaw) || yearRaw < 1895 || yearRaw > 2100) {
    return { error: "Year must be an integer between 1895 and 2100." };
  }

  const director = typeof body.director === "string" ? body.director.trim() : "";
  if (director === "" || director.length > 150) {
    return { error: "Director is required (max 150 characters)." };
  }

  const durationMinutesRaw = body.durationMinutes === undefined || body.durationMinutes === ""
    ? 120
    : Number(body.durationMinutes);
  if (!Number.isInteger(durationMinutesRaw) || durationMinutesRaw <= 0 || durationMinutesRaw > 600) {
    return { error: "Duration minutes must be a whole number between 1 and 600." };
  }

  const durationRaw = typeof body.duration === "string" ? body.duration.trim() : "";
  const duration = durationRaw !== "" ? durationRaw.slice(0, 30) : `${durationMinutesRaw} min`;

  const ratingRaw = typeof body.rating === "string" ? body.rating.trim() : "";
  const rating = ratingRaw !== "" ? ratingRaw.slice(0, 10) : "12+";

  const moodRaw = typeof body.mood === "string" ? body.mood.trim().toLowerCase() : "thrilling";
  if (!ALLOWED_MOODS.includes(moodRaw)) {
    return { error: "Mood must be one of: thrilling, emotional, light." };
  }

  const styleRaw = typeof body.style === "string" ? body.style.trim().toLowerCase() : "real";
  if (!ALLOWED_STYLES.includes(styleRaw)) {
    return { error: "Style must be one of: futuristic, real, animated." };
  }

  const imageInput = typeof body.image === "string" ? body.image.trim() : "";
  if (!isSafeImagePath(imageInput)) {
    return { error: "Image must be a safe images/ path or http(s) URL." };
  }
  const image = imageInput !== "" ? imageInput : "images/movie-orbital.jpg";

  const description = typeof body.description === "string" ? body.description.trim() : "";
  if (description === "") {
    return { error: "Description is required." };
  }

  return {
    value: {
      name,
      year: yearRaw,
      category,
      categoryLabel,
      director,
      duration,
      durationMinutes: durationMinutesRaw,
      rating,
      mood: moodRaw,
      style: styleRaw,
      price,
      image,
      description
    }
  };
}

function validateBookingInput(body) {
  if (!body || typeof body !== "object") {
    return { error: "Request body is required." };
  }

  const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
  if (fullName === "" || fullName.length > 120) {
    return { error: "Full name is required (max 120 characters)." };
  }

  const email = typeof body.email === "string" ? body.email.trim() : "";
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailPattern.test(email) || email.length > 150) {
    return { error: "A valid email address is required." };
  }

  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  const digitsOnly = phone.replace(/\D/g, "");
  const phonePattern = /^[+\d\s()-]+$/;
  if (phone === "" || !phonePattern.test(phone) || digitsOnly.length < 10 || digitsOnly.length > 15) {
    return { error: "A valid phone number (10 to 15 digits) is required." };
  }

  const movieName = typeof body.movieName === "string" ? body.movieName.trim() : "";
  if (movieName === "" || movieName.length > 150) {
    return { error: "Movie selection is required." };
  }

  const screeningDate = typeof body.screeningDate === "string" ? body.screeningDate.trim() : "";
  const todayString = getLocalTodayString();
  if (!isValidIsoDate(screeningDate) || screeningDate < todayString) {
    return { error: "Screening date must be today or a future date." };
  }

  const ticketsCount = Number(body.ticketsCount);
  if (!Number.isInteger(ticketsCount) || ticketsCount < 1 || ticketsCount > 10) {
    return { error: "Tickets count must be an integer between 1 and 10." };
  }

  const note = typeof body.note === "string" ? body.note.trim() : "";
  if (note.length > 300) {
    return { error: "Booking note cannot exceed 300 characters." };
  }

  return {
    value: {
      fullName,
      email,
      phone,
      movieName,
      screeningDate,
      ticketsCount,
      note
    }
  };
}

// 1. GET /api/movies — returns movie cards and TMDB metadata
app.get("/api/movies", async (req, res) => {
  const sortOptions = {
    default: "m.id ASC",
    "price-asc": "m.price ASC, m.name ASC",
    "price-desc": "m.price DESC, m.name ASC",
    "name-asc": "m.name ASC, m.id ASC",
    "name-desc": "m.name DESC, m.id ASC",
    "rating-asc": "m.tmdb_rating ASC NULLS LAST, m.name ASC",
    "rating-desc": "m.tmdb_rating DESC NULLS LAST, m.name ASC",
    "votes-asc": "m.tmdb_vote_count ASC, m.name ASC",
    "votes-desc": "m.tmdb_vote_count DESC, m.name ASC",
    "duration-asc": "m.duration_minutes ASC, m.name ASC",
    "duration-desc": "m.duration_minutes DESC, m.name ASC",
    "year-asc": "m.year ASC, m.name ASC",
    "year-desc": "m.year DESC, m.name ASC"
  };
  const orderBy = sortOptions[req.query.sort] || sortOptions.default;

  try {
    const sql =
      "SELECT " + MOVIE_COLUMNS + ", " +
      "m.tmdb_movie_id AS \"tmdbMovieId\", " +
      "m.tmdb_rating AS \"tmdbRating\", " +
      "m.tmdb_vote_count AS \"tmdbVoteCount\", " +
      "m.trailer_key AS \"trailerKey\", " +
      "COALESCE((SELECT STRING_AGG(g.name, ', ' ORDER BY g.name) " +
      "FROM movie_genres AS mg INNER JOIN genres AS g ON g.id = mg.genre_id " +
      "WHERE mg.movie_id = m.id), m.category_label) AS \"genreNames\", " +
      "COALESCE((SELECT STRING_AGG(a.full_name || " +
      "CASE WHEN ma.character_name = '' THEN '' ELSE ' as ' || ma.character_name END, " +
      "', ' ORDER BY ma.cast_order, a.full_name) " +
      "FROM movie_actors AS ma INNER JOIN actors AS a ON a.id = ma.actor_id " +
      "WHERE ma.movie_id = m.id), '') AS \"castNames\" " +
      "FROM movies AS m ORDER BY " + orderBy;

    const result = await pool.query(sql);
    return res.status(200).json(result.rows);
  } catch (error) {
    console.error("Error fetching movies:", error);
    return res.status(500).json({ error: "Failed to load movies from the database." });
  }
});

app.get("/api/events", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        id,
        title,
        date_label AS "dateLabel",
        hall,
        price,
        card_description AS "cardDescription",
        description,
        image,
        highlights
      FROM events
      ORDER BY id ASC
    `);

    res.status(200).json(result.rows);
  } catch (error) {
    console.error("Error fetching events:", error);

    res.status(500).json({
      error: "Failed to load events"
    });
  }
});

// 2. POST /api/movies — adds a movie card (admin page)
app.post("/api/movies", async (req, res) => {
  const { error: validationError, value } = validateMovieInput(req.body);
  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  try {
    const insertSql = `
      INSERT INTO movies (
        name, year, category, category_label, director, duration,
        duration_minutes, rating, mood, style, price, image, description
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING ${MOVIE_COLUMNS}
    `;
    const params = [
      value.name,
      value.year,
      value.category,
      value.categoryLabel,
      value.director,
      value.duration,
      value.durationMinutes,
      value.rating,
      value.mood,
      value.style,
      value.price,
      value.image,
      value.description
    ];
    const result = await pool.query(insertSql, params);
    return res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error("Error creating movie:", error);
    return res.status(500).json({ error: "Failed to save movie to the database." });
  }
});

// Update one movie card (admin page)
app.put("/api/movies/:id", async (req, res) => {
  if (!/^\d+$/.test(req.params.id)) {
    return res.status(404).json({ error: "Movie not found." });
  }
  const movieId = Number(req.params.id);
  const { error: validationError, value } = validateMovieInput(req.body);
  if (validationError) return res.status(400).json({ error: validationError });

  try {
    const sql =
      "UPDATE movies SET name=$1, year=$2, category=$3, category_label=$4, director=$5, " +
      "duration=$6, duration_minutes=$7, rating=$8, mood=$9, style=$10, price=$11, image=$12, " +
      "description=$13 WHERE id=$14 RETURNING " + MOVIE_COLUMNS;
    const result = await pool.query(sql, [
      value.name, value.year, value.category, value.categoryLabel, value.director,
      value.duration, value.durationMinutes, value.rating, value.mood, value.style,
      value.price, value.image, value.description, movieId
    ]);
    if (!result.rowCount) return res.status(404).json({ error: "Movie not found." });
    return res.status(200).json(result.rows[0]);
  } catch (error) {
    console.error("Error updating movie:", error);
    return res.status(500).json({ error: "Failed to update movie." });
  }
});
// 3. DELETE /api/movies/:id — deletes a movie card (admin page)
app.delete("/api/movies/:id", async (req, res) => {
  const rawId = req.params.id;
  if (!/^\d+$/.test(rawId)) {
    return res.status(404).json({ error: "Movie not found." });
  }

  const movieId = Number(rawId);
  if (!Number.isSafeInteger(movieId) || movieId <= 0) {
    return res.status(404).json({ error: "Movie not found." });
  }

  try {
    const result = await pool.query("DELETE FROM movies WHERE id = $1 RETURNING id", [movieId]);
    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Movie not found." });
    }
    return res.status(204).end();
  } catch (error) {
    console.error("Error deleting movie:", error);
    return res.status(500).json({ error: "Failed to delete movie from the database." });
  }
});

// 4. POST /api/bookings — saves a visitor booking submission
app.post("/api/bookings", async (req, res) => {
  const { error: validationError, value } = validateBookingInput(req.body);
  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  try {
    const insertSql = `
      INSERT INTO bookings (
        full_name, email, phone, movie_name, screening_date, tickets_count, note
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING ${BOOKING_COLUMNS}
    `;
    const params = [
      value.fullName,
      value.email,
      value.phone,
      value.movieName,
      value.screeningDate,
      value.ticketsCount,
      value.note
    ];
    const result = await pool.query(insertSql, params);
    return res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error("Error creating booking:", error);
    return res.status(500).json({ error: "Failed to save booking to the database." });
  }
});

// 5. GET /api/bookings — returns all booking submissions (admin page)
app.get("/api/bookings", async (_req, res) => {
  try {
    const result = await pool.query(
      `SELECT ${BOOKING_COLUMNS} FROM bookings ORDER BY created_at DESC, id DESC`
    );
    return res.status(200).json(result.rows);
  } catch (error) {
    console.error("Error fetching bookings:", error);
    return res.status(500).json({ error: "Failed to load bookings from the database." });
  }
});

// Import one movie by its TMDB movie ID (admin page)
app.post("/api/tmdb/import", (req, res) => {
  const tmdbId = Number(req.body && req.body.tmdbId);
  if (!Number.isSafeInteger(tmdbId) || tmdbId <= 0) {
    return res.status(400).json({ error: "Enter a valid TMDB movie ID." });
  }
  if (!process.env.TMDB_ACCESS_TOKEN) {
    return res.status(503).json({ error: "TMDB_ACCESS_TOKEN is missing from the server environment." });
  }

  const child = spawn(process.execPath, [path.join(__dirname, "scripts", "import-tmdb.js")], {
    env: { ...process.env, TMDB_MOVIE_ID: String(tmdbId) },
    stdio: ["ignore", "pipe", "pipe"]
  });
  let output = "";
  child.stdout.on("data", (chunk) => { output += chunk.toString(); });
  child.stderr.on("data", (chunk) => { output += chunk.toString(); });
  child.on("error", (error) => {
    console.error("TMDB importer process failed:", error);
    if (!res.headersSent) res.status(500).json({ error: "Could not start the TMDB importer." });
  });
  child.on("close", (code) => {
    if (res.headersSent) return;
    if (code !== 0) return res.status(502).json({ error: "TMDB import failed. Check the server log and TMDB credentials." });
    return res.status(201).json({ message: "Movie imported from TMDB.", details: output.trim() });
  });
});
app.use("/api", (_req, res) => {
  return res.status(404).json({ error: "API route not found." });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Lumiere Cinema server running at http://localhost:${PORT}`);
  });
}

module.exports = {
  app,
  validateMovieInput,
  validateBookingInput
};




