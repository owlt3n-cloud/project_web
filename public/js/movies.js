async function initMoviesCatalog() {
  const grid = document.getElementById("movies-grid");
  const emptyState = document.getElementById("empty-state");
  const summary = document.getElementById("results-summary");
  const statusBanner = document.getElementById("catalog-status");
  const search = document.getElementById("movie-search");
  const sort = document.getElementById("movie-sort");
  const filters = document.querySelectorAll("#genre-filters .filter-btn");
  const reset = document.getElementById("reset-filters-btn");

  if (!grid || !emptyState || !summary || typeof fetchMoviesFromApi !== "function") {
    return;
  }

  let catalogMovies = [];
  let hasLoaded = false;
  let hasLoadError = false;
  let category = "all";
  let query = "";
  let order = "default";

  function showStatus(message, isError) {
    if (!statusBanner) {
      return;
    }
    statusBanner.textContent = message;
    statusBanner.classList.remove("is-hidden");
    statusBanner.classList.toggle("status-banner--error", Boolean(isError));
  }

  function hideStatus() {
    if (!statusBanner) {
      return;
    }
    statusBanner.textContent = "";
    statusBanner.classList.add("is-hidden");
    statusBanner.classList.remove("status-banner--error");
  }

  function getMovies() {
    let movies = catalogMovies.slice();

    // фильтр
    if (category === "watchlist") {
      const savedIds = getSavedMovieIds();
      movies = movies.filter((movie) => savedIds.includes(movie.id));
    } else if (category !== "all") {
      movies = movies.filter((movie) => movie.category === category);
    }

    // поиск
    const searchText = query.trim().toLowerCase();
    if (searchText !== "") {
      movies = movies.filter((movie) => {
        const movieText = `${movie.name} ${movie.director || ""} ${movie.description || ""}`.toLowerCase();
        return movieText.includes(searchText);
      });
    }

    // сортировка
    if (order === "price-asc") {
      movies.sort((a, b) => a.price - b.price);
    } else if (order === "price-desc") {
      movies.sort((a, b) => b.price - a.price);
    } else if (order === "name-asc") {
      movies.sort((a, b) => a.name.localeCompare(b.name));
    } else if (order === "name-desc") {
      movies.sort((a, b) => b.name.localeCompare(a.name));
    }

    return movies;
  }

  function toggleWatchlist(movie) {
    const savedIds = getSavedMovieIds();
    const isSaved = savedIds.includes(movie.id);
    let updatedSavedIds = savedIds;

    if (isSaved) {
      updatedSavedIds = savedIds.filter((id) => id !== movie.id);
    } else {
      updatedSavedIds.push(movie.id);
    }

    localStorage.setItem(STORAGE_KEYS.savedMovies, JSON.stringify(updatedSavedIds));
    updateSavedBadge();
    render();
  }

  function createCard(movie, savedIds) {
    const card = document.createElement("article");
    card.className = "movie-card";

    const media = document.createElement("div");
    media.className = "movie-card-media";

    const image = document.createElement("img");
    image.src = movie.image;
    image.alt = movie.name + " film still";
    image.loading = "lazy";

    const genre = document.createElement("span");
    genre.className = "movie-genre-pill";
    genre.textContent = movie.categoryLabel;

    const rating = document.createElement("span");
    rating.className = "movie-rating-pill";
    rating.textContent = movie.rating;

    media.appendChild(image);
    media.appendChild(genre);
    media.appendChild(rating);

    const body = document.createElement("div");
    body.className = "movie-card-body";

    const meta = document.createElement("div");
    meta.className = "movie-meta";

    const director = document.createElement("span");
    director.textContent = movie.director;

    const duration = document.createElement("span");
    duration.textContent = [movie.year, movie.duration].filter(Boolean).join(" · ");

    meta.appendChild(director);
    meta.appendChild(duration);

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

    const button = document.createElement("button");
    button.type = "button";
    button.className = "fav-btn";

    const isSaved = savedIds.includes(movie.id);
    if (isSaved) {
      button.classList.add("is-saved");
      button.textContent = "✓ In Watchlist";
      button.setAttribute("aria-pressed", "true");
    } else {
      button.textContent = "+ Watchlist";
      button.setAttribute("aria-pressed", "false");
    }

    button.addEventListener("click", () => toggleWatchlist(movie));

    footer.appendChild(price);
    footer.appendChild(button);

    body.appendChild(meta);
    body.appendChild(title);
    body.appendChild(description);
    body.appendChild(footer);

    card.appendChild(media);
    card.appendChild(body);

    return card;
  }

  function render() {
    if (!hasLoaded) {
      return;
    }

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

    const movieWord = movies.length === 1 ? "movie" : "movies";
    summary.textContent = "Showing " + movies.length + " " + movieWord;

    if (movies.length === 0) {
      grid.classList.add("is-hidden");
      emptyState.classList.remove("is-hidden");
    } else {
      grid.classList.remove("is-hidden");
      emptyState.classList.add("is-hidden");
    }

    movies.forEach((movie) => {
      const card = createCard(movie, savedIds);
      grid.appendChild(card);
    });
  }

  // поиск при вводе
  if (search) {
    search.addEventListener("input", () => {
      query = search.value;
      render();
    });
  }

  // выбор сортировки
  if (sort) {
    sort.addEventListener("change", () => {
      order = sort.value;
      render();
    });
  }

  // выбор категории
  filters.forEach((button) => {
    button.addEventListener("click", () => {
      category = button.dataset.category || "all";

      filters.forEach((item) => {
        item.classList.toggle("active", item === button);
      });

      render();
    });
  });

  if (reset) {
    reset.addEventListener("click", () => {
      category = "all";
      query = "";
      order = "default";

      if (search) {
        search.value = "";
      }

      if (sort) {
        sort.value = "default";
      }

      filters.forEach((button) => {
        button.classList.toggle("active", button.dataset.category === "all");
      });

      render();
    });
  }

  grid.classList.add("is-hidden");
  emptyState.classList.add("is-hidden");
  summary.textContent = "Loading movies...";
  showStatus("Loading movies from the server...", false);

  try {
    catalogMovies = await fetchMoviesFromApi();
    hasLoaded = true;
    hasLoadError = false;
    hideStatus();
    render();
  } catch (error) {
    hasLoaded = true;
    hasLoadError = true;
    showStatus(
      "Could not load movies from the server. Please make sure the server and PostgreSQL database are running.",
      true
    );
    render();
  }
}

initMoviesCatalog();
