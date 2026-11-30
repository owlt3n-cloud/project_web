/* =========================================================
   Movies page features (movies.html)
   R3 · Cards from data + search & filter | E3 · Sort | E4 · Watchlist
   ========================================================= */

// Holds active filter, search, and sort state for the catalog
function initMoviesCatalog() {
  const gridEl = document.getElementById("movies-grid");
  const emptyEl = document.getElementById("empty-state");
  const summaryEl = document.getElementById("results-summary");
  const searchInput = document.getElementById("movie-search");
  const sortSelect = document.getElementById("movie-sort");
  const filterContainer = document.getElementById("genre-filters");
  const resetBtn = document.getElementById("reset-filters-btn");

  if (!gridEl || !emptyEl || !summaryEl || typeof MOVIES_DATA === "undefined") {
    return;
  }

  let activeCategory = "all";
  let searchQuery = "";
  let sortOrder = "default";

  const filterButtons = filterContainer ? Array.from(filterContainer.querySelectorAll(".filter-btn")) : [];

  // R3 · Filters movies by selected genre button and search query
  function getFilteredMovies() {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return MOVIES_DATA.filter((movie) => {
      const matchesCategory = activeCategory === "all" || movie.category === activeCategory;
      const matchesSearch =
        normalizedQuery === "" ||
        movie.name.toLowerCase().includes(normalizedQuery) ||
        movie.director.toLowerCase().includes(normalizedQuery) ||
        movie.description.toLowerCase().includes(normalizedQuery);

      return matchesCategory && matchesSearch;
    });
  }

  // E3 · Sort: sorts filtered movie cards by price or title in both directions
  function sortMovies(moviesList) {
    const copy = [...moviesList];

    if (sortOrder === "price-asc") {
      copy.sort((a, b) => a.price - b.price);
    } else if (sortOrder === "price-desc") {
      copy.sort((a, b) => b.price - a.price);
    } else if (sortOrder === "name-asc") {
      copy.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortOrder === "name-desc") {
      copy.sort((a, b) => b.name.localeCompare(a.name));
    }

    return copy;
  }

  // E4 · Watchlist: toggles movie ID in localStorage and syncs header badge
  function toggleWatchlist(movieId, buttonEl) {
    const savedIds = getSavedMovieIds();
    const exists = savedIds.includes(movieId);
    const updatedIds = exists
      ? savedIds.filter((id) => id !== movieId)
      : [...savedIds, movieId];

    localStorage.setItem(STORAGE_KEYS.savedMovies, JSON.stringify(updatedIds));

    const isNowSaved = !exists;
    buttonEl.classList.toggle("is-saved", isNowSaved);
    buttonEl.textContent = isNowSaved ? "✓ In Watchlist" : "+ Watchlist";
    buttonEl.setAttribute("aria-pressed", String(isNowSaved));

    updateSavedBadge();
  }

  // R3 · Builds movie card DOM elements safely with createElement and textContent
  function createMovieCard(movie, savedIds) {
    const card = document.createElement("article");
    card.className = "movie-card";

    const media = document.createElement("div");
    media.className = "movie-card-media";

    const img = document.createElement("img");
    img.src = movie.image;
    img.alt = `${movie.name} movie preview`;

    const genrePill = document.createElement("span");
    genrePill.className = "movie-genre-pill";
    genrePill.textContent = movie.categoryLabel;

    const ratingPill = document.createElement("span");
    ratingPill.className = "movie-rating-pill";
    ratingPill.textContent = movie.rating;

    media.appendChild(img);
    media.appendChild(genrePill);
    media.appendChild(ratingPill);

    const body = document.createElement("div");
    body.className = "movie-card-body";

    const meta = document.createElement("div");
    meta.className = "movie-meta";

    const directorSpan = document.createElement("span");
    directorSpan.textContent = movie.director;

    const durationSpan = document.createElement("span");
    durationSpan.textContent = movie.duration;

    meta.appendChild(directorSpan);
    meta.appendChild(durationSpan);

    const title = document.createElement("h2");
    title.className = "movie-title";
    title.textContent = movie.name;

    const description = document.createElement("p");
    description.className = "movie-description";
    description.textContent = movie.description;

    const footer = document.createElement("div");
    footer.className = "movie-card-footer";

    const price = document.createElement("span");
    price.className = "movie-price";
    price.textContent = formatPriceKzt(movie.price);

    const isSaved = savedIds.includes(movie.id);
    const favBtn = document.createElement("button");
    favBtn.type = "button";
    favBtn.className = isSaved ? "fav-btn is-saved" : "fav-btn";
    favBtn.textContent = isSaved ? "✓ In Watchlist" : "+ Watchlist";
    favBtn.setAttribute("aria-pressed", String(isSaved));
    favBtn.addEventListener("click", () => {
      toggleWatchlist(movie.id, favBtn);
    });

    footer.appendChild(price);
    footer.appendChild(favBtn);

    body.appendChild(meta);
    body.appendChild(title);
    body.appendChild(description);
    body.appendChild(footer);

    card.appendChild(media);
    card.appendChild(body);

    return card;
  }

  function renderCards() {
    const filtered = getFilteredMovies();
    const sorted = sortMovies(filtered);
    const savedIds = getSavedMovieIds();

    gridEl.replaceChildren();

    const noun = sorted.length === 1 ? "movie" : "movies";
    summaryEl.textContent = `Showing ${sorted.length} ${noun}`;

    if (sorted.length === 0) {
      gridEl.classList.add("is-hidden");
      emptyEl.classList.remove("is-hidden");
      return;
    }

    gridEl.classList.remove("is-hidden");
    emptyEl.classList.add("is-hidden");

    sorted.forEach((movie) => {
      const cardEl = createMovieCard(movie, savedIds);
      gridEl.appendChild(cardEl);
    });
  }

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      searchQuery = searchInput.value;
      renderCards();
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener("change", () => {
      sortOrder = sortSelect.value;
      renderCards();
    });
  }

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      activeCategory = btn.dataset.category || "all";

      filterButtons.forEach((item) => {
        item.classList.toggle("active", item === btn);
      });

      renderCards();
    });
  });

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      activeCategory = "all";
      searchQuery = "";
      sortOrder = "default";

      if (searchInput) {
        searchInput.value = "";
      }
      if (sortSelect) {
        sortSelect.value = "default";
      }
      filterButtons.forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.category === "all");
      });

      renderCards();
    });
  }

  renderCards();
}

initMoviesCatalog();
