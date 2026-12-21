-- Remove only the old hand-written demo rows.
-- TMDB-imported rows have tmdb_movie_id set and are preserved.
BEGIN;

DELETE FROM movies
WHERE tmdb_movie_id IS NULL
  AND lower(trim(name)) IN (
    'interstellar',
    'eternal sunshine of the spotless mind',
    '1+1 (the intouchables)',
    'fight club',
    'john wick',
    'the transporter',
    'the matrix',
    'the shawshank redemption',
    'the game',
    'guardians of the galaxy',
    'avengers: doomsday',
    'shrek',
    'wall-e',
    'kung fu panda',
    'orbital echoes',
    'the last metro',
    'winter in almaty',
    'clockwork sparrow',
    'desert signal',
    'silver velocity',
    'paper lanterns',
    'cloud harbor',
    'shadow archive',
    'steppe symphony'
  );

COMMIT;
