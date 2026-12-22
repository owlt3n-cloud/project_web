
-- random price from 2000 through 4000 tg

UPDATE movies
SET price = (20 + FLOOR(RANDOM() * 21)::INTEGER) * 100
WHERE tmdb_movie_id IS NOT NULL
RETURNING id, name, price;
