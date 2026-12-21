-- Add TMDB catalog metadata and normalized relationships to the existing project.
-- Safe for an existing database: this migration does not drop movies, bookings, or prices.

CREATE TABLE IF NOT EXISTS genres (
  id SERIAL PRIMARY KEY,
  tmdb_genre_id INTEGER NOT NULL UNIQUE,
  name VARCHAR(80) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS directors (
  id SERIAL PRIMARY KEY,
  tmdb_person_id INTEGER UNIQUE,
  full_name VARCHAR(150) NOT NULL
);

CREATE TABLE IF NOT EXISTS actors (
  id SERIAL PRIMARY KEY,
  tmdb_person_id INTEGER NOT NULL UNIQUE,
  full_name VARCHAR(150) NOT NULL
);

ALTER TABLE movies
  ADD COLUMN IF NOT EXISTS tmdb_movie_id INTEGER,
  ADD COLUMN IF NOT EXISTS director_id INTEGER,
  ADD COLUMN IF NOT EXISTS tmdb_rating NUMERIC(3,1),
  ADD COLUMN IF NOT EXISTS tmdb_vote_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS trailer_key VARCHAR(50);

CREATE UNIQUE INDEX IF NOT EXISTS movies_tmdb_movie_id_unique
  ON movies (tmdb_movie_id)
  WHERE tmdb_movie_id IS NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'movies_director_id_fkey'
      AND conrelid = 'movies'::regclass
  ) THEN
    ALTER TABLE movies
      ADD CONSTRAINT movies_director_id_fkey
      FOREIGN KEY (director_id) REFERENCES directors(id) ON DELETE SET NULL;
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS movie_genres (
  movie_id INTEGER NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
  genre_id INTEGER NOT NULL REFERENCES genres(id) ON DELETE RESTRICT,
  PRIMARY KEY (movie_id, genre_id)
);

CREATE TABLE IF NOT EXISTS movie_actors (
  movie_id INTEGER NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
  actor_id INTEGER NOT NULL REFERENCES actors(id) ON DELETE RESTRICT,
  character_name VARCHAR(150) NOT NULL DEFAULT '',
  cast_order SMALLINT NOT NULL DEFAULT 0 CHECK (cast_order >= 0),
  PRIMARY KEY (movie_id, actor_id)
);

CREATE INDEX IF NOT EXISTS movie_genres_genre_id_idx ON movie_genres (genre_id);
CREATE INDEX IF NOT EXISTS movie_actors_actor_id_idx ON movie_actors (actor_id);
CREATE INDEX IF NOT EXISTS movies_tmdb_rating_idx ON movies (tmdb_rating DESC);

COMMENT ON COLUMN movies.image IS
  'Poster URL or local image path. TMDB imports store a TMDB image URL here.';
COMMENT ON COLUMN movies.price IS
  'Cinema demo ticket price in KZT; supplied by this project, not by TMDB.';
