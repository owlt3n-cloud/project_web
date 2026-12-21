require("dotenv").config();
const { Pool } = require("pg");

const token = process.env.TMDB_ACCESS_TOKEN;
if (!token) throw new Error("Set TMDB_ACCESS_TOKEN in your local environment first.");

const pool = new Pool();
const pages = Math.min(Math.max(Number(process.env.TMDB_IMPORT_PAGES || 5), 1), 20);
const language = process.env.TMDB_LANGUAGE || "en-US";

async function api(path) {
  const url = new URL("https://api.themoviedb.org/3" + path);
  const headers = { Accept: "application/json" };
  const looksLikeReadToken = token.startsWith("eyJ") && token.split(".").length === 3;

  if (looksLikeReadToken) {
    headers.Authorization = "Bearer " + token;
  } else {
    url.searchParams.set("api_key", token);
  }

  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error("TMDB request failed: HTTP " + response.status + " (" + path + ")");
  return response.json();
}

function mapCategory(genres) {
  const ids = new Set((genres || []).map((item) => item.id));
  if (ids.has(16)) return ["animation", "animated", "light"];
  if (ids.has(878)) return ["sci-fi", "futuristic", "thrilling"];
  if (ids.has(28) || ids.has(12)) return ["action", "real", "thrilling"];
  return ["drama", "real", "emotional"];
}

async function importMovie(summary) {
  const movie = await api("/movie/" + summary.id +
    "?append_to_response=credits,videos&language=" + encodeURIComponent(language));
  const director = (movie.credits?.crew || []).find((person) => person.job === "Director");
  const genres = movie.genres || [];
  const [category, style, mood] = mapCategory(genres);
  const releaseYear = Number((movie.release_date || "").slice(0, 4)) || 2000;
  const minutes = Number(movie.runtime) > 0 ? Number(movie.runtime) : 120;
  const image = movie.poster_path
    ? "https://image.tmdb.org/t/p/w500" + movie.poster_path
    : "images/movie-orbital.jpg";
  const trailer = (movie.videos?.results || []).find(
    (video) => video.site === "YouTube" && video.type === "Trailer" && video.key
  );
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    let directorId = null;
    if (director) {
      const result = await client.query(
        "INSERT INTO directors (tmdb_person_id, full_name) VALUES ($1, $2) " +
        "ON CONFLICT (tmdb_person_id) DO UPDATE SET full_name=EXCLUDED.full_name RETURNING id",
        [director.id, director.name]
      );
      directorId = result.rows[0].id;
    }

    const label = (genres.map((item) => item.name).join(" / ") || "Drama").slice(0, 50);
    const name = movie.title || movie.original_title || "Untitled";
    const price = 2000 + Math.floor(Math.random() * 21) * 100;
    const values = [
      name, releaseYear, category, label, director?.name || "Unknown",
      minutes + " min", minutes, "12+", mood, style, price,
      image.slice(0, 255), movie.overview || "Synopsis not provided by TMDB.",
      movie.id, directorId, Number(movie.vote_average || 0),
      Number(movie.vote_count || 0), trailer?.key || null
    ];

    const saved = await client.query(
      "INSERT INTO movies (name,year,category,category_label,director,duration,duration_minutes," +
      "rating,mood,style,price,image,description,tmdb_movie_id,director_id,tmdb_rating," +
      "tmdb_vote_count,trailer_key) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18) " +
      "ON CONFLICT (tmdb_movie_id) WHERE tmdb_movie_id IS NOT NULL DO UPDATE SET " +
      "name=EXCLUDED.name,year=EXCLUDED.year,category=EXCLUDED.category,category_label=EXCLUDED.category_label," +
      "director=EXCLUDED.director,duration=EXCLUDED.duration,duration_minutes=EXCLUDED.duration_minutes," +
      "image=EXCLUDED.image,description=EXCLUDED.description,director_id=EXCLUDED.director_id," +
      "tmdb_rating=EXCLUDED.tmdb_rating,tmdb_vote_count=EXCLUDED.tmdb_vote_count,trailer_key=EXCLUDED.trailer_key " +
      "RETURNING id, price",
      values
    );
    const movieId = saved.rows[0].id;

    await client.query("DELETE FROM movie_genres WHERE movie_id=$1", [movieId]);
    for (const genre of genres) {
      const result = await client.query(
        "INSERT INTO genres (tmdb_genre_id,name) VALUES ($1,$2) " +
        "ON CONFLICT (tmdb_genre_id) DO UPDATE SET name=EXCLUDED.name RETURNING id",
        [genre.id, genre.name]
      );
      await client.query(
        "INSERT INTO movie_genres (movie_id,genre_id) VALUES ($1,$2) ON CONFLICT DO NOTHING",
        [movieId, result.rows[0].id]
      );
    }

    await client.query("DELETE FROM movie_actors WHERE movie_id=$1", [movieId]);
    for (const actor of (movie.credits?.cast || []).slice(0, 12)) {
      const result = await client.query(
        "INSERT INTO actors (tmdb_person_id,full_name) VALUES ($1,$2) " +
        "ON CONFLICT (tmdb_person_id) DO UPDATE SET full_name=EXCLUDED.full_name RETURNING id",
        [actor.id, actor.name]
      );
      await client.query(
        "INSERT INTO movie_actors (movie_id,actor_id,character_name,cast_order) VALUES ($1,$2,$3,$4) " +
        "ON CONFLICT (movie_id,actor_id) DO UPDATE SET character_name=EXCLUDED.character_name," +
        "cast_order=EXCLUDED.cast_order",
        [movieId, result.rows[0].id, actor.character || "", actor.order || 0]
      );
    }
    await client.query("COMMIT");
    console.log("Imported " + name + " (ticket price kept at " + saved.rows[0].price + " KZT).");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

async function main() {
  const oneMovieId = Number(process.env.TMDB_MOVIE_ID);
  if (Number.isSafeInteger(oneMovieId) && oneMovieId > 0) {
    await importMovie({ id: oneMovieId });
    return;
  }

  let processed = 0;
  for (let page = 1; page <= pages; page += 1) {
    const result = await api("/discover/movie?include_adult=false&sort_by=popularity.desc&page=" +
      page + "&language=" + encodeURIComponent(language));
    for (const summary of result.results || []) {
      try {
        await importMovie(summary);
        processed += 1;
      } catch (error) {
        console.error("Skipped TMDB movie " + summary.id + ": " + error.message);
      }
    }
  }
  console.log("Done. " + processed + " movies processed.");
}

main().catch((error) => {
  console.error("TMDB import failed:", error.message);
  process.exitCode = 1;
}).finally(() => pool.end());



