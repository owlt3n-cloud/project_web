-- Assign independent demo ticket prices to TMDB-imported movies only.
-- Run after database/02_tmdb_catalog.sql and the TMDB import.
-- Each updated row receives a random price from 2,000 through 4,000 KZT
-- in 100 KZT increments. Existing non-TMDB movie prices remain unchanged.

UPDATE movies
SET price = (20 + FLOOR(RANDOM() * 21)::INTEGER) * 100
WHERE tmdb_movie_id IS NOT NULL
RETURNING id, name, price;
