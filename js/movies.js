function initMoviesCatalog() {
  const grid = document.getElementById("movies-grid");
  const emptyState = document.getElementById("empty-state");
  const summary = document.getElementById("results-summary");
  const search = document.getElementById("movie-search");
  const sort = document.getElementById("movie-sort");
  const filters = Array.from(document.querySelectorAll("#genre-filters .filter-btn"));
  const reset = document.getElementById("reset-filters-btn");

  if (!grid || !emptyState || !summary || typeof MOVIES_DATA === "undefined") return;

  let category = "all";
  let query = "";
  let order = "default";

  function getMovies() {
    const searchText = query.trim().toLowerCase();
    const savedIds = new Set(getSavedMovieIds());
    const movies = MOVIES_DATA.filter((movie) => {
      const matchesCategory = category === "all" ||
        (category === "watchlist" ? savedIds.has(movie.id) : movie.category === category);
      const text = `${movie.name} ${movie.director} ${movie.description}`.toLowerCase();
      return matchesCategory && text.includes(searchText);
    });

    if (order === "price-asc") movies.sort((a, b) => a.price - b.price);
    if (order === "price-desc") movies.sort((a, b) => b.price - a.price);
    if (order === "name-asc") movies.sort((a, b) => a.name.localeCompare(b.name));
    if (order === "name-desc") movies.sort((a, b) => b.name.localeCompare(a.name));
    return movies;
  }

  function toggleWatchlist(movie, button) {
    const saved = getSavedMovieIds();
    const isSaved = saved.includes(movie.id);
    const updated = isSaved ? saved.filter((id) => id !== movie.id) : [...saved, movie.id];
    localStorage.setItem(STORAGE_KEYS.savedMovies, JSON.stringify(updated));
    button.classList.toggle("is-saved", !isSaved);
    button.textContent = isSaved ? "+ Watchlist" : "✓ In Watchlist";
    button.setAttribute("aria-pressed", String(!isSaved));
    updateSavedBadge();
    render();
  }

  function createCard(movie, savedIds) {
    const card = document.createElement("article");
    card.className = "movie-card";

    const media = document.createElement("div");
    media.className = "movie-card-media";
    media.style.aspectRatio = "2 / 3";
    const image = document.createElement("img");
    image.src = movie.image;
    image.alt = `${movie.name} film still`;
    image.loading = "lazy";
    image.style.objectFit = "contain";
    const genre = document.createElement("span");
    genre.className = "movie-genre-pill";
    genre.textContent = movie.categoryLabel;
    const rating = document.createElement("span");
    rating.className = "movie-rating-pill";
    rating.textContent = movie.rating;
    media.append(image, genre, rating);

    const body = document.createElement("div");
    body.className = "movie-card-body";
    const meta = document.createElement("div");
    meta.className = "movie-meta";
    const director = document.createElement("span");
    director.textContent = movie.director;
    const duration = document.createElement("span");
    duration.textContent = `${movie.year} · ${movie.duration}`;
    meta.append(director, duration);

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
    const button = document.createElement("button");
    button.type = "button";
    button.className = isSaved ? "fav-btn is-saved" : "fav-btn";
    button.textContent = isSaved ? "✓ In Watchlist" : "+ Watchlist";
    button.setAttribute("aria-pressed", String(isSaved));
    button.addEventListener("click", () => toggleWatchlist(movie, button));
    footer.append(price, button);
    body.append(meta, title, description, footer);
    card.append(media, body);
    return card;
  }

  function render() {
    const movies = getMovies();
    const savedIds = getSavedMovieIds();
    grid.replaceChildren();
    summary.textContent = `Showing ${movies.length} ${movies.length === 1 ? "movie" : "movies"}`;
    grid.classList.toggle("is-hidden", movies.length === 0);
    emptyState.classList.toggle("is-hidden", movies.length !== 0);
    movies.forEach((movie) => grid.appendChild(createCard(movie, savedIds)));
  }

  search?.addEventListener("input", () => {
    query = search.value;
    render();
  });

  sort?.addEventListener("change", () => {
    order = sort.value;
    render();
  });

  filters.forEach((button) => button.addEventListener("click", () => {
    category = button.dataset.category || "all";
    filters.forEach((item) => item.classList.toggle("active", item === button));
    render();
  }));

  reset?.addEventListener("click", () => {
    category = "all";
    query = "";
    order = "default";
    if (search) search.value = "";
    if (sort) sort.value = "default";
    filters.forEach((button) => button.classList.toggle("active", button.dataset.category === "all"));
    render();
  });

  render();
}

initMoviesCatalog();
