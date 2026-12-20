# Lumière Cinema

Lumière Cinema is a full-stack web application for an independent cinema in Almaty built with semantic HTML, responsive CSS, vanilla JavaScript, a Node.js + Express REST API, and a PostgreSQL database. Visitors can explore halls and events, browse, search, filter, and sort live movie screenings loaded from PostgreSQL, calculate ticket and snack budgets, take a Movie Night Finder quiz, and submit seat reservations that persist in the database, while staff can review bookings and add or remove films via a dedicated admin dashboard.

## Team & Contributions

| Member | Pages & Components |
| :--- | :--- |
| **Aziz** | `index.html`, `movies.html`, `js/home.js`, `js/movies.js` (gallery slider, catalog search, genre filters, price/title sorting, Watchlist `localStorage` + API loading) |
| **Valentin** | `events.html`, `js/events.js` (live Almaty premiere countdown timer, accessible event modal window with `Esc`/focus trap) |
| **Aikyn** | `planner.html`, `js/planner.js` (live ticket & snack cost calculator, FAQ keyboard-accessible accordion, Watchlist API summary) |
| **Ruslan** | `booking.html`, `js/booking.js`, `admin.html`, `js/admin.js`, `server.js`, `database/` (booking form validation & `POST /api/bookings`, character counter, Movie Night Finder quiz, Express API, PostgreSQL schema/seed, admin panel) |
| **All Members** | `js/common.js`, `css/styles.css` (burger menu, dark/light theme, shared scroll-to-top button, 375px responsive layout, `README.md`, presentation) |

## Midterm Fixes

| Feedback (what was wrong) | What we changed | File(s) |
| :--- | :--- | :--- |
| Scroll-to-top (`↑ Top`) button was only on `index.html`, missing on the other pages | Moved `initScrollToTop()` into shared `js/common.js` (removed duplicate from `js/home.js`) and added `#scroll-top-btn` with `aria-label` to every page | `public/js/common.js`, `public/js/home.js`, `public/*.html` |
| Orphan `<label>` without `for` in Planner addons and missing `aria-label` attributes on nav/controls | Replaced `<label>` group heading with `<span class="field-label">`, added missing `aria-label` attributes on `<nav>`, filter group, burger button, watchlist badge, and slider dots | `public/planner.html`, `public/index.html`, `public/movies.html`, `public/js/home.js` |
| Inline `<style>` and inline `style="..."` rules mixed with layout CSS; tight flex rows near 375px width | Moved card media and slider control styles into `css/styles.css`, added `overflow-x: clip` and `flex-wrap: wrap` to caption, card meta/footer, and calculator total rows | `public/css/styles.css`, `public/index.html`, `public/movies.html` |

## How to Run on a New Computer

1. **Prerequisites**
   - Install **Node.js** (v18 or newer) and **npm**.
   - Install and start **PostgreSQL** (e.g., PostgreSQL 18 on `localhost:5432`).
2. **Clone the repository and install dependencies**
   ```bash
   git clone <repository-url>
   cd project_web
   npm install
   ```
3. **Create the `.env` file**
   - Copy `.env.example` to `.env`:
     ```bash
     cp .env.example .env
     ```
   - Open `.env` and set your local PostgreSQL password in `PGPASSWORD` (and adjust `PGUSER`, `PGDATABASE`, or `PORT` if needed).
4. **Create and seed the PostgreSQL database**
   ```bash
   createdb -U postgres lumiere_cinema
   psql -U postgres -d lumiere_cinema -f database/schema.sql
   psql -U postgres -d lumiere_cinema -f database/seed.sql
   ```
5. **Start the server and open the website**
   ```bash
   npm start
   ```
   - Public website: `http://localhost:3000`
   - Admin dashboard (not linked in the public menu): `http://localhost:3000/admin.html`

## API Routes

| Method | Route | What it does | Status Codes |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/movies` | Returns all movie cards ordered by `id` | `200` (JSON array), `500` |
| `POST` | `/api/movies` | Validates body and inserts a new movie card | `201` (created movie), `400` (`{ "error": ... }`), `500` |
| `DELETE` | `/api/movies/:id` | Deletes a movie card by numeric `id` | `204` (deleted), `404` (`{ "error": ... }`), `500` |
| `POST` | `/api/bookings` | Validates and saves a visitor booking submission | `201` (saved booking), `400` (`{ "error": ... }`), `500` |
| `GET` | `/api/bookings` | Returns all visitor booking submissions (newest first) | `200` (JSON array), `500` |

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
