async function initMoviesCatalog() {
  const grid = document.getElementById("movies-grid");
  const emptyState = document.getElementById("empty-state");
  const summary = document.getElementById("results-summary");
  const statusBanner = document.getElementById("catalog-status");
  const search = document.getElementById("movie-search");
  const sort = document.getElementById("movie-sort");
  const filterContainer = document.getElementById("genre-filters");
  const reset = document.getElementById("reset-filters-btn");

  if (!grid || !emptyState || !summary) return;

  let catalogMovies = [];
  let hasLoaded = false;
  let hasLoadError = false;
  let category = new URLSearchParams(window.location.search).get("filter") === "watchlist" ? "watchlist" : "all";
  let query = "";
  let order = sort ? sort.value : "default";
  const trailerModal = document.createElement("div");
  trailerModal.className = "modal-backdrop";
  trailerModal.setAttribute("role", "dialog");
  trailerModal.setAttribute("aria-modal", "true");
  trailerModal.setAttribute("aria-labelledby", "movie-trailer-title");

  const trailerDialog = document.createElement("div");
  trailerDialog.className = "modal-dialog";
  const closeTrailer = document.createElement("button");
  closeTrailer.type = "button";
  closeTrailer.className = "modal-close";
  closeTrailer.setAttribute("aria-label", "Close trailer");
  const closeTrailerIcon = document.createElement("span");
  closeTrailerIcon.className = "modal-close-icon";
  closeTrailerIcon.textContent = "×";
  closeTrailer.appendChild(closeTrailerIcon);

  const trailerTitle = document.createElement("h2");
  trailerTitle.className = "modal-title";
  trailerTitle.id = "movie-trailer-title";
  const trailerFrame = document.createElement("iframe");
  trailerFrame.title = "Movie trailer";
  trailerFrame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
  trailerFrame.allowFullscreen = true;
  trailerFrame.referrerPolicy = "strict-origin-when-cross-origin";
  trailerFrame.style.width = "100%";
  trailerFrame.style.aspectRatio = "16 / 9";
  trailerFrame.style.border = "0";
  trailerDialog.append(closeTrailer, trailerTitle, trailerFrame);
  trailerModal.appendChild(trailerDialog);
  document.body.appendChild(trailerModal);

  function closeTrailerModal() {
    trailerModal.classList.remove("is-open");
    document.body.classList.remove("modal-open");
    trailerFrame.src = "about:blank";
  }

  // Trailer
  function openTrailerModal(movie) {
    trailerTitle.textContent = movie.name + " — Trailer";
    trailerFrame.src = "https://www.youtube-nocookie.com/embed/" +
      encodeURIComponent(movie.trailerKey) + "?autoplay=1&rel=0";
    trailerModal.classList.add("is-open");
    document.body.classList.add("modal-open");
    closeTrailer.focus();
  }

  closeTrailer.addEventListener("click", closeTrailerModal);
  trailerModal.addEventListener("click", (event) => {
    if (event.target === trailerModal) closeTrailerModal();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && trailerModal.classList.contains("is-open")) closeTrailerModal();
  });

  function showStatus(message, isError) {
    if (!statusBanner) return;
    statusBanner.textContent = message;
    statusBanner.classList.remove("is-hidden");
    statusBanner.classList.toggle("status-banner--error", Boolean(isError));
  }

  function hideStatus() {
    if (!statusBanner) return;
    statusBanner.textContent = "";
    statusBanner.classList.add("is-hidden");
    statusBanner.classList.remove("status-banner--error");
  }

  function getMovieGenres(movie) {
    if (Array.isArray(movie.genres)) {
      return movie.genres.map((genre) => String(genre).trim()).filter(Boolean);
    }
    const source = movie.genreNames || movie.categoryLabel || movie.category || "";
    return String(source).split(/[\\/,]/).map((genre) => genre.trim()).filter(Boolean);
  }

  // Find genre
  function renderGenreFilters(movies) {
    if (!filterContainer) return;
    const watchlistButton = filterContainer.querySelector('[data-category="watchlist"]');
    const genreNames = [...new Set(movies.flatMap(getMovieGenres))].sort((a, b) => a.localeCompare(b));

    filterContainer.querySelectorAll("[data-genre]").forEach((button) => button.remove());
    genreNames.forEach((genreName) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "filter-btn";
      button.dataset.genre = genreName;
      button.textContent = genreName;
      filterContainer.insertBefore(button, watchlistButton);
    });
    updateActiveFilter();
  }

  function updateActiveFilter() {
    if (!filterContainer) return;
    filterContainer.querySelectorAll(".filter-btn").forEach((button) => {
      const isActive = category === "watchlist"
        ? button.dataset.category === "watchlist"
        : category === "all"
          ? button.dataset.category === "all"
          : button.dataset.genre === category;
      button.classList.toggle("active", isActive);
    });
  }

  function reconcileSavedMovies(movies) {
    const catalogIds = new Map(movies.map((movie) => [String(movie.id), movie.id]));
    const seen = new Set();
    const savedIds = [];

    getSavedMovieIds().forEach((storedId) => {
      const key = String(storedId);
      if (catalogIds.has(key) && !seen.has(key)) {
        seen.add(key);
        savedIds.push(catalogIds.get(key));
      }
    });

    localStorage.setItem(STORAGE_KEYS.savedMovies, JSON.stringify(savedIds));
    updateSavedBadge();
  }

  async function loadCatalog() {
    hasLoaded = false;
    hasLoadError = false;
    grid.classList.add("is-hidden");
    summary.textContent = "Loading movies...";
    showStatus("Loading movies from the database...", false);
    try {
      const response = await fetch("/api/movies?sort=" + encodeURIComponent(order));
      if (!response.ok) throw new Error("Could not load movies (HTTP " + response.status + ").");
      const movies = await response.json();
      if (!Array.isArray(movies)) throw new Error("Unexpected movie list format from server.");
      catalogMovies = movies;
      renderGenreFilters(movies);
      reconcileSavedMovies(movies);
      hasLoaded = true;
      hideStatus();
      render();
    } catch (error) {
      hasLoaded = true;
      hasLoadError = true;
      showStatus(error.message || "Could not load movies from PostgreSQL.", true);
      render();
    }
  }

  function getMovies() {
    let movies = catalogMovies.slice();

    // Find genre apply
    if (category === "watchlist") {
      const savedIds = getSavedMovieIds();
      movies = movies.filter((movie) => savedIds.includes(movie.id));
    } else if (category !== "all") {
      movies = movies.filter((movie) => getMovieGenres(movie).includes(category));
    }

    // Search
    const searchText = query.trim().toLowerCase();
    if (searchText) {
      movies = movies.filter((movie) => {
        const text = [movie.name, movie.director, movie.description, movie.genreNames, movie.castNames]
          .filter(Boolean).join(" ").toLowerCase();
        return text.includes(searchText);
      });
    }
    return movies;
  }

  // Add to watchlist
  function toggleWatchlist(movie) {
    const savedIds = getSavedMovieIds();
    const updated = savedIds.includes(movie.id)
      ? savedIds.filter((id) => id !== movie.id)
      : savedIds.concat(movie.id);
    localStorage.setItem(STORAGE_KEYS.savedMovies, JSON.stringify(updated));
    updateSavedBadge();
    render();
  }

  function createCard(movie, savedIds) {
    const card = document.createElement("article");
    card.className = "movie-card";

    const media = document.createElement("div");
    media.className = "movie-card-media";
    const image = document.createElement("img");
    image.src = movie.image || "images/movie-orbital.jpg";
    image.alt = movie.name + " poster";
    image.loading = "lazy";
    image.addEventListener("error", () => {
      if (!image.src.endsWith("/images/movie-orbital.jpg")) image.src = "images/movie-orbital.jpg";
    }, { once: true });

    const title = document.createElement("h2");
    title.className = "movie-title movie-title-overlay";
    title.textContent = movie.name;
    const hoverDescription = document.createElement("p");
    hoverDescription.className = "movie-card-hover-description";
    hoverDescription.textContent = movie.description || "";
    media.append(image, title, hoverDescription);

    if (movie.trailerKey) {
      const trailer = document.createElement("button");
      trailer.type = "button";
      trailer.className = "btn btn-secondary btn-sm movie-trailer-button";
      trailer.textContent = "Trailer";
      trailer.setAttribute("aria-label", "Watch trailer for " + movie.name);
      trailer.addEventListener("click", () => openTrailerModal(movie));
      media.appendChild(trailer);
    }

    const body = document.createElement("div");
    body.className = "movie-card-body";

    const tags = document.createElement("div");
    tags.className = "movie-card-tags";
    const genre = document.createElement("span");
    genre.className = "movie-genre-pill";
    genre.textContent = getMovieGenres(movie).join(", ") || movie.category || "Genre unavailable";
    const score = document.createElement("span");
    score.className = "movie-rating-pill";
    score.textContent = Number.isFinite(Number(movie.tmdbRating)) && Number(movie.tmdbRating) > 0
      ? "★ " + Number(movie.tmdbRating).toFixed(1)
      : "No rating";
    score.title = movie.tmdbVoteCount
      ? Number(movie.tmdbVoteCount).toLocaleString() + " TMDB votes"
      : "TMDB rating unavailable";
    tags.append(genre, score);

    const meta = document.createElement("div");
    meta.className = "movie-meta";
    const director = document.createElement("span");
    director.textContent = movie.director || "Director unavailable";
    const year = document.createElement("span");
    year.textContent = movie.year ? String(movie.year) : "Year unavailable";
    const duration = document.createElement("span");
    duration.textContent = movie.duration || "Runtime unavailable";
    const ageRating = document.createElement("span");
    ageRating.textContent = "Age " + (movie.rating || "12+");
    meta.append(director, year, duration, ageRating);

    body.append(tags, meta);

    const footer = document.createElement("div");
    footer.className = "movie-card-footer";
    const price = document.createElement("span");
    price.className = "movie-price";
    price.textContent = formatPriceKzt(movie.price);

    const watch = document.createElement("button");
    watch.type = "button";
    watch.className = "fav-btn";
    const isSaved = savedIds.includes(movie.id);
    watch.classList.toggle("is-saved", isSaved);
    watch.textContent = isSaved ? "✓ In Watchlist" : "+ Watchlist";
    watch.setAttribute("aria-pressed", String(isSaved));
    watch.addEventListener("click", () => toggleWatchlist(movie));

    footer.append(price, watch);
    body.appendChild(footer);
    card.append(media, body);
    return card;
  }

  function render() {
    if (!hasLoaded) return;
    if (hasLoadError) {
      grid.replaceChildren();
      grid.classList.add("is-hidden");
      emptyState.classList.add("is-hidden");
      summary.textContent = "Movies unavailable";
      return;
    }

    const movies = getMovies();
    const savedIds = getSavedMovieIds();
    updateActiveFilter();
    grid.replaceChildren();
    summary.textContent = "Showing " + movies.length + (movies.length === 1 ? " movie" : " movies");
    grid.classList.toggle("is-hidden", movies.length === 0);
    emptyState.classList.toggle("is-hidden", movies.length !== 0);
    movies.forEach((movie) => grid.appendChild(createCard(movie, savedIds)));
  }

  // Search render
  if (search) search.addEventListener("input", () => { query = search.value; render(); });

  // Sorting req
  if (sort) sort.addEventListener("change", () => { order = sort.value; loadCatalog(); });


  
  if (filterContainer) filterContainer.addEventListener("click", (event) => {
    const button = event.target.closest(".filter-btn");
    if (!button || !filterContainer.contains(button)) return;
    category = button.dataset.category === "watchlist"
      ? "watchlist"
      : button.dataset.genre || "all";
    render();
  });
  if (reset) reset.addEventListener("click", () => {
    category = "all";
    query = "";
    order = "default";
    if (search) search.value = "";
    if (sort) sort.value = "default";
    updateActiveFilter();
    loadCatalog();
  });

  await loadCatalog();
}

initMoviesCatalog();


