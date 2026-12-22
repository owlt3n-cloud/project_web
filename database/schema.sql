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


CREATE TABLE events (
  id SERIAL PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  date_label VARCHAR(100) NOT NULL,
  hall VARCHAR(100) NOT NULL,
  price VARCHAR(30) NOT NULL,
  card_description TEXT NOT NULL,
  description TEXT NOT NULL,
  image VARCHAR(500) NOT NULL,
  highlights JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO events (
  title,
  date_label,
  hall,
  price,
  card_description,
  description,
  image,
  highlights
) VALUES
(
  'Midnight Sci-Fi Marathon',
  'Every Friday · 22:00',
  'Hall 1 Grand IMAX',
  '4,900 KZT',
  'Back-to-back IMAX double feature with midnight espresso bar.',
  'Experience two sci-fi spectacles back to back in 4K Laser projection.',
  'https://images.unsplash.com/photo-1489599849927-2ee91ced0ba7?auto=format&fit=crop&w=1200&q=85',
  '["22:00 — Orbital Echoes", "00:20 — Espresso break", "00:40 — Desert Signal"]'
),
(
  'Director Q&A: Winter in Almaty',
  'Saturday · 18:30',
  'Hall 3 Art-House',
  '3,200 KZT',
  'Special screening followed by a live conversation with the director.',
  'An intimate evening screening followed by a live discussion.',
  'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?auto=format&fit=crop&w=1200&q=85',
  '["18:30 — Film screening", "20:15 — Live Q&A", "Signed poster giveaway"]'
),
(
  'Rooftop Classic Cinema Night',
  'Sunday · 20:30',
  'Sky Terrace Open-Air',
  '3,500 KZT',
  'Open-air retrospective under the stars.',
  'Watch restored cinema classics under the night sky.',
  'https://images.unsplash.com/photo-1478720568477-152d9b164e26?auto=format&fit=crop&w=1200&q=85',
  '["20:00 — Terrace opens", "20:30 — Film screening", "Wireless headphones"]'
),
(
  'Family Animation Morning',
  'Saturday · 11:00',
  'Hall 4 Family',
  '1,900 KZT',
  'A family-friendly screening with creative activities.',
  'A welcoming weekend screening designed for families.',
  'https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=1200&q=85',
  '["10:30 — Origami workshop", "11:00 — Animation screening", "Kids popcorn box"]'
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
