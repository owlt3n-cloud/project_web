# Lumière Cinema

Lumière Cinema is a full-stack web application for an independent cinema in Almaty built with semantic HTML, responsive CSS, vanilla JavaScript, a Node.js + Express REST API, and a PostgreSQL database. Visitors can explore halls and events, browse, search, filter, and sort live movie screenings loaded from PostgreSQL, calculate ticket and snack budgets, take a Movie Night Finder quiz, and submit seat reservations that persist in the database, while staff can review bookings and add or remove films via a dedicated admin dashboard.

## Team & Contributions

| Member | Pages & Components |
| :--- | :--- |
| **Aziz** | `index.html`, `movies.html`, `home.js`, `js/movies.js` (gallery slider, catalog search, genre filters, price/title sorting, Watchlist), `importing TMDB` |
| **Valentin** | |
| **Aikyn** | |
| **Ruslan** | |
| **All Members** | |

## Midterm Fixes

| Feedback (what was wrong) | What we changed | File(s) |
| :--- | :--- | :--- |
| Scroll-to-top (`↑ Top`) button was only on `index.html`, missing on the other pages | Moved `initScrollToTop()` into shared `js/common.js` (removed duplicate from `js/home.js`) and added `#scroll-top-btn` with `aria-label` to every page | `public/js/common.js`, `public/js/home.js`, `public/*.html` |
| Orphan `<label>` without `for` in Planner addons and missing `aria-label` attributes on nav/controls | Replaced `<label>` group heading with `<span class="field-label">`, added missing `aria-label` attributes on `<nav>`, filter group, burger button, watchlist badge, and slider dots | `public/planner.html`, `public/index.html`, `public/movies.html`, `public/js/home.js` |
| Inline `<style>` and inline `style="..."` rules mixed with layout CSS; tight flex rows near 375px width | Moved card media and slider control styles into `css/styles.css`, added `overflow-x: clip` and `flex-wrap: wrap` to caption, card meta/footer, and calculator total rows | `public/css/styles.css`, `public/index.html`, `public/movies.html` |

## Local Setup and TMDB Movie Import

### Prerequisites

Install Node.js 18 or newer and PostgreSQL. Keep the TMDB access token and database password in the local .env file; do not commit that file.

### Fresh database

Run these commands from the repository folder. The base schema script resets its tables, so use it only with a new or disposable database.

~~~powershell
npm.cmd install
Copy-Item .env.example .env
~~~

Edit .env and set PGHOST, PGPORT, PGDATABASE, PGUSER, PGPASSWORD, and TMDB_ACCESS_TOKEN. TMDB_IMPORT_PAGES=5 imports up to about 100 popular movies.

Create the database and its tables. If PostgreSQL tools are not on PATH, use their full paths (for example, C:\Program Files\PostgreSQL\18\bin\createdb.exe).

~~~powershell
createdb -U postgres lumiere_cinema
psql -U postgres -d lumiere_cinema -f database/schema.sql
psql -U postgres -d lumiere_cinema -f database/02_tmdb_catalog.sql
psql -U postgres -d lumiere_cinema -f database/04_remove_legacy_demo_movies.sql
node .\scripts\import-tmdb.js
npm.cmd start
~~~

Open http://localhost:3000 and http://localhost:3000/movies.html. The importer fetches movie details, genres, directors, cast, poster URLs, ratings, and YouTube trailer keys from TMDB, then stores them in PostgreSQL. It uses an upsert on the TMDB movie ID, so importing again updates matching records instead of creating duplicates.

### Existing database

Do not rerun database/schema.sql on a database that already contains project data because it drops and recreates the base tables. Apply the catalog migration and legacy-row cleanup instead:

~~~powershell
psql -U postgres -d lumiere_cinema -f database/02_tmdb_catalog.sql
psql -U postgres -d lumiere_cinema -f database/04_remove_legacy_demo_movies.sql
node .\scripts\import-tmdb.js
~~~

database/seed.sql no longer inserts hand-written demo movies. The TMDB importer is the catalog data source.

### Admin dashboard

Open http://localhost:3000/admin.html. The dashboard can import one movie by TMDB ID and edit existing movie records.

## API Routes

| Method | Route | What it does |
| :--- | :--- | :--- |
| GET | /api/movies?sort=... | Returns movie records from PostgreSQL; sorting uses a server-side SQL allowlist. |
| POST | /api/movies | Adds a manually entered movie. |
| PUT | /api/movies/:id | Updates an existing movie. |
| DELETE | /api/movies/:id | Deletes a movie by its database ID. |
| POST | /api/tmdb/import | Imports one movie by TMDB ID using the server-side importer. |
| POST | /api/bookings | Validates and saves a booking. |
| GET | /api/bookings | Returns saved bookings, newest first. |

## Database Tables

### 1. `movies`

| Column | Type & Constraints | Purpose |
| :--- | :--- | :--- |
| `id` | `SERIAL PRIMARY KEY` | Unique movie identifier |
| `name` | `VARCHAR(150) NOT NULL` | Movie title |
| `year` | `INTEGER NOT NULL CHECK (year >= 1895 AND year <= 2100)` | Release year |
| `category` | `VARCHAR(30) NOT NULL CHECK (category IN ('action', 'drama', 'sci-fi', 'animation'))` | Filter category slug |
| `category_label` | `VARCHAR(50) NOT NULL` | Display genre label |
| `director` | `VARCHAR(150) NOT NULL` | Director name(s) |
| `duration` | `VARCHAR(30) NOT NULL` | Display duration string (e.g. `169 min`, `TBA`) |
| `duration_minutes` | `INTEGER NOT NULL CHECK (duration_minutes > 0)` | Numeric duration used by the Quiz |
| `rating` | `VARCHAR(10) NOT NULL` | Age rating badge (`0+`, `6+`, `12+`, `16+`, `18+`, `TBD`) |
| `mood` | `VARCHAR(30) NOT NULL CHECK (mood IN ('thrilling', 'emotional', 'light'))` | Quiz matching mood |
| `style` | `VARCHAR(30) NOT NULL CHECK (style IN ('futuristic', 'real', 'animated'))` | Quiz matching visual style |
| `price` | `INTEGER NOT NULL CHECK (price > 0)` | Ticket price in KZT |
| `image` | `VARCHAR(255) NOT NULL` | Path or URL to movie poster image |
| `description` | `TEXT NOT NULL` | Short film synopsis |
| `created_at` | `TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP` | Row creation timestamp |

### 2. `bookings`

| Column | Type & Constraints | Purpose |
| :--- | :--- | :--- |
| `id` | `SERIAL PRIMARY KEY` | Unique booking identifier |
| `full_name` | `VARCHAR(120) NOT NULL` | Visitor full name |
| `email` | `VARCHAR(150) NOT NULL` | Visitor contact email |
| `phone` | `VARCHAR(40) NOT NULL` | Visitor contact phone |
| `movie_name` | `VARCHAR(150) NOT NULL` | Selected movie title |
| `screening_date` | `DATE NOT NULL` | Selected screening date (`YYYY-MM-DD`) |
| `tickets_count` | `INTEGER NOT NULL CHECK (tickets_count >= 1 AND tickets_count <= 10)` | Number of reserved seats (`1`–`10`) |
| `note` | `TEXT NOT NULL DEFAULT ''` | Optional seating/accessibility note (max 300 chars) |
| `created_at` | `TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP` | Submission timestamp |
