DROP TABLE IF EXISTS bookings;
DROP TABLE IF EXISTS movies;

CREATE TABLE movies (
  id SERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  year INTEGER NOT NULL CHECK (year >= 1895 AND year <= 2100),
  category VARCHAR(30) NOT NULL CHECK (category IN ('action', 'drama', 'sci-fi', 'animation')),
  category_label VARCHAR(50) NOT NULL,
  director VARCHAR(150) NOT NULL,
  duration VARCHAR(30) NOT NULL,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
  rating VARCHAR(10) NOT NULL,
  mood VARCHAR(30) NOT NULL CHECK (mood IN ('thrilling', 'emotional', 'light')),
  style VARCHAR(30) NOT NULL CHECK (style IN ('futuristic', 'real', 'animated')),
  price INTEGER NOT NULL CHECK (price > 0),
  image VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE bookings (
  id SERIAL PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  movie_name VARCHAR(150) NOT NULL,
  screening_date DATE NOT NULL,
  tickets_count INTEGER NOT NULL CHECK (tickets_count >= 1 AND tickets_count <= 10),
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
