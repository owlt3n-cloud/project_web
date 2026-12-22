async function initMoviesCatalog() {
  const grid = document.getElementById("movies-grid");
  const emptyState = document.getElementById("empty-state");
  const summary = document.getElementById("results-summary");
  const statusBanner = document.getElementById("catalog-status");
  const search = document.getElementById("movie-search");
  const sort = document.getElementById("movie-sort");
  const filters = document.querySelectorAll("#genre-filters .filter-btn");
  const reset = document.getElementById("reset-filters-btn");

  if (!grid || !emptyState || !summary) return;

  let catalogMovies = [];
  let hasLoaded = false;
  let hasLoadError = false;
  let category = "all";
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
    if (category === "watchlist") {
      const savedIds = getSavedMovieIds();
      movies = movies.filter((movie) => savedIds.includes(movie.id));
    } else if (category !== "all") {
      movies = movies.filter((movie) => movie.category === category);
    }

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

    const genre = document.createElement("span");
    genre.className = "movie-genre-pill";
    genre.textContent = movie.genreNames || movie.categoryLabel || movie.category;
    const age = document.createElement("span");
    age.className = "movie-rating-pill";
    age.textContent = movie.rating || "12+";
    const hoverDescription = document.createElement("p");
    hoverDescription.className = "movie-card-hover-description";
    hoverDescription.textContent = movie.description || "";
    media.append(image, genre, age, hoverDescription);

    const body = document.createElement("div");
    body.className = "movie-card-body";
    const meta = document.createElement("div");
    meta.className = "movie-meta";
    const director = document.createElement("span");
    director.textContent = movie.director || "Director unavailable";
    const duration = document.createElement("span");
    duration.textContent = [movie.year, movie.duration].filter(Boolean).join(" · ");
    meta.append(director, duration);

    const title = document.createElement("h2");
    title.className = "movie-title";
    title.textContent = movie.name;
    body.append(meta, title);

    if (Number.isFinite(Number(movie.tmdbRating)) && Number(movie.tmdbRating) > 0) {
      const score = document.createElement("p");
      score.className = "admin-item-meta";
      score.textContent = "TMDB rating: " + Number(movie.tmdbRating).toFixed(1) +
        (movie.tmdbVoteCount ? " · " + Number(movie.tmdbVoteCount).toLocaleString() + " votes" : "");
      body.appendChild(score);
    }

    const footer = document.createElement("div");
    footer.className = "movie-card-footer";
    const price = document.createElement("span");
    price.className = "movie-price";
    price.textContent = formatPriceKzt(movie.price);

    const actions = document.createElement("div");
    actions.className = "movie-card-actions";
    const watch = document.createElement("button");
    watch.type = "button";
    watch.className = "fav-btn";
    const isSaved = savedIds.includes(movie.id);
    watch.classList.toggle("is-saved", isSaved);
    watch.textContent = isSaved ? "✓ In Watchlist" : "+ Watchlist";
    watch.setAttribute("aria-pressed", String(isSaved));
    watch.addEventListener("click", () => toggleWatchlist(movie));
    actions.appendChild(watch);

    if (movie.trailerKey) {
      const trailer = document.createElement("button");
      trailer.type = "button";
      trailer.className = "btn btn-secondary btn-sm";
      trailer.textContent = "Trailer";
      trailer.setAttribute("aria-label", "Watch trailer for " + movie.name);
      trailer.addEventListener("click", () => openTrailerModal(movie));
      actions.appendChild(trailer);
    }

    footer.append(price, actions);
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
    grid.replaceChildren();
    summary.textContent = "Showing " + movies.length + (movies.length === 1 ? " movie" : " movies");
    grid.classList.toggle("is-hidden", movies.length === 0);
    emptyState.classList.toggle("is-hidden", movies.length !== 0);
    movies.forEach((movie) => grid.appendChild(createCard(movie, savedIds)));
  }

  if (search) search.addEventListener("input", () => { query = search.value; render(); });
  if (sort) sort.addEventListener("change", () => { order = sort.value; loadCatalog(); });
  filters.forEach((button) => button.addEventListener("click", () => {
    category = button.dataset.category || "all";
    filters.forEach((item) => item.classList.toggle("active", item === button));
    render();
  }));
  if (reset) reset.addEventListener("click", () => {
    category = "all";
    query = "";
    order = "default";
    if (search) search.value = "";
    if (sort) sort.value = "default";
    filters.forEach((button) => button.classList.toggle("active", button.dataset.category === "all"));
    loadCatalog();
  });

  await loadCatalog();
}

initMoviesCatalog();


