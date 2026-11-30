# Lumière Cinema — Midterm 2 Project

An interactive 5-page cinema website built with semantic HTML, responsive CSS (light and dark themes), and vanilla JavaScript (`defer`, no frameworks or external plugins).

## Live Demo

- **GitHub Pages:** `https://<your-username>.github.io/<your-repo-name>/` *(update after enabling GitHub Pages)*

## Project Structure

```text
project/
├── index.html          # Home page: hero, screening halls, gallery slider, scroll-to-top
├── movies.html         # Catalog page: cards from data.js, search, filter, sort, watchlist
├── events.html         # Events page: festival countdown timer & event details modal
├── planner.html        # Planner page: live ticket/snack calculator & FAQ accordion
├── booking.html        # Booking page: movie finder quiz, booking form validation & char counter
├── css/
│   └── styles.css      # Light/dark theme variables + 375px mobile & 1280px desktop layout
├── js/
│   ├── common.js       # R1 Burger menu, R2 Dark/light theme (localStorage), watchlist badge sync
│   ├── data.js         # MOVIES_DATA array (10 cinema objects)
│   ├── home.js         # Image gallery slider & scroll-to-top button
│   ├── movies.js       # R3 Cards from data + search/filter, sort, watchlist toggle
│   ├── events.js       # Live countdown timer & modal window
│   ├── planner.js      # Live cost calculator, watchlist summary & FAQ accordion
│   └── booking.js      # R4 Form validation, character counter & movie night finder quiz
├── images/             # Local cinema & film frame assets
└── README.md
```

---

## Midterm 2 features

> Replace `[Member 1]` – `[Member 5]` with your team members' real names before submitting on GitHub.

### Who Does What (Defense Split — 2 Primary Features per Member)

| Member | Page Focus | Feature 1 | Feature 2 | JS File(s) |
| :--- | :--- | :--- | :--- | :--- |
| **[Member 1]** | `index.html` | **R1 · Burger menu** (all pages) | **Image gallery / slider** (prev/next, arrows, loop) | `js/common.js`, `js/home.js` |
| **[Member 2]** | `movies.html` | **R3 · Cards from data** (`data.js`, search & genre filter) | **Sort** (price & title, both directions) | `js/data.js`, `js/movies.js` |
| **[Member 3]** | `events.html` | **R2 · Dark / light theme** (`localStorage`, all pages) | **Modal window** (`×`, outside click, `Esc`) | `js/common.js`, `js/events.js` |
| **[Member 4]** | `planner.html` | **Ticket & snack calculator** (live `input` updates) | **FAQ Accordion** (open one, hide others) | `js/planner.js` |
| **[Member 5]** | `booking.html` | **R4 · Form validation** (`preventDefault`, inline errors, reset) | **Character counter** (`X / 300` + limit warning) | `js/booking.js` |

### All Implemented Features by Page (4 Required + 10 Extra — 2 Extra per Page)

| Page | Required Features | Extra Feature 1 | Extra Feature 2 | Page Maintainer |
| :--- | :--- | :--- | :--- | :--- |
| **All Pages** | **R1** Burger menu, **R2** Dark/Light theme | — | — | `[Member 1]` & `[Member 3]` |
| `index.html` | — | **Image gallery / slider** | **Scroll-to-top button** | `[Member 1]` |
| `movies.html` | **R3** Cards from `data.js` + search & filter | **Sort** (price & title) | **Watchlist / Favourites** (`localStorage` + header counter) | `[Member 2]` |
| `events.html` | — | **Countdown timer** (live every second) | **Modal window** (details, `×`, outside click, `Esc`) | `[Member 3]` |
| `planner.html` | — | **Ticket & snack calculator** (`input` event) | **FAQ Accordion** | `[Member 4]` |
| `booking.html` | **R4** Booking form validation (`textContent`) | **Character counter** (`300` limit warning) | **Movie Night Finder Quiz** *(custom idea)* | `[Member 5]` |

---

## Code Rules Followed

- All `<script>` tags are placed in `<head>` with `defer`; zero inline `onclick="..."` handlers in HTML.
- Strictly `const` and `let` (no `var`), and strict equality `===` / `!==` (no `==`).
- UI visibility and states controlled via CSS classes (`classList`) rather than inline `.style` edits.
- All dynamic text and user-submitted content rendered via `textContent` and `document.createElement` (no `innerHTML`).
- Tested for zero Console errors at both **375px** (mobile) and **1280px** (desktop).
