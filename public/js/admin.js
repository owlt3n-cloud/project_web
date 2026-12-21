/*
   Admin Dashboard:
   1. List visitor booking submissions (GET /api/bookings)
   2. Add a movie card (POST /api/movies)
   3. Delete any movie card (DELETE /api/movies/:id)
*/

function setBannerState(bannerEl, message, variant) {
  if (!bannerEl) {
    return;
  }

  if (!message) {
    bannerEl.textContent = "";
    bannerEl.classList.add("is-hidden");
    bannerEl.classList.remove("status-banner--error", "status-banner--success");
    return;
  }

  bannerEl.textContent = message;
  bannerEl.classList.remove("is-hidden", "status-banner--error", "status-banner--success");
  if (variant === "error") {
    bannerEl.classList.add("status-banner--error");
  } else if (variant === "success") {
    bannerEl.classList.add("status-banner--success");
  }
}

async function readErrorMessage(response, fallbackMessage) {
  try {
    const data = await response.json();
    if (data && data.error) {
      return data.error;
    }
  } catch (_parseError) {
    // Keep fallback message when response is not JSON
  }
  return fallbackMessage;
}

function createBookingItemElement(booking) {
  const card = document.createElement("article");
  card.className = "admin-item";

  const content = document.createElement("div");
  content.className = "admin-item-content";

  const title = document.createElement("h3");
  title.className = "admin-item-title";
  const ticketWord = Number(booking.ticketsCount) === 1 ? "ticket" : "tickets";
  title.textContent = `${booking.fullName} — ${booking.movieName} (${booking.ticketsCount} ${ticketWord})`;

  const meta = document.createElement("p");
  meta.className = "admin-item-meta";
  meta.textContent = `Screening: ${booking.screeningDate} · ${booking.email} · ${booking.phone}`;

  content.appendChild(title);
  content.appendChild(meta);

  if (booking.note) {
    const note = document.createElement("p");
    note.className = "admin-item-text";
    note.textContent = `Note: ${booking.note}`;
    content.appendChild(note);
  }

  card.appendChild(content);
  return card;
}

async function loadBookingsList() {
  const statusEl = document.getElementById("bookings-status");
  const listEl = document.getElementById("bookings-list");
  if (!listEl) {
    return;
  }

  setBannerState(statusEl, "Loading visitor bookings...", "info");
  listEl.replaceChildren();

  try {
    const response = await fetch("/api/bookings");
    if (!response.ok) {
      const msg = await readErrorMessage(response, `Failed to load bookings (HTTP ${response.status}).`);
      throw new Error(msg);
    }

    const bookings = await response.json();
    if (!Array.isArray(bookings)) {
      throw new Error("Unexpected bookings format from server.");
    }

    if (bookings.length === 0) {
      setBannerState(statusEl, "No visitor bookings yet. Submit the Booking form to see entries here.", "info");
      return;
    }

    setBannerState(statusEl, "", "info");
    bookings.forEach((booking) => {
      listEl.appendChild(createBookingItemElement(booking));
    });
  } catch (error) {
    setBannerState(
      statusEl,
      error.message || "Could not load bookings from the server.",
      "error"
    );
  }
}

function createAdminMovieElement(movie, onEditMovie, onDeleteMovie) {
  const card = document.createElement("article");
  card.className = "admin-item";
  const poster = document.createElement("img");
  poster.src = movie.image || "images/movie-orbital.jpg";
  poster.alt = movie.name + " poster";
  poster.loading = "lazy";
  poster.style.width = "72px";
  poster.style.height = "108px";
  poster.style.objectFit = "cover";
  poster.addEventListener("error", () => { poster.src = "images/movie-orbital.jpg"; }, { once: true });
  const content = document.createElement("div");
  content.className = "admin-item-content";
  const title = document.createElement("h3");
  title.className = "admin-item-title";
  title.textContent = movie.name + " (" + movie.year + ")";
  const meta = document.createElement("p");
  meta.className = "admin-item-meta";
  meta.textContent = (movie.categoryLabel || movie.category) + " · " + movie.director +
    " · " + movie.duration + " · " + formatPriceKzt(movie.price);
  const desc = document.createElement("p");
  desc.className = "admin-item-text";
  desc.textContent = movie.description;
  content.append(title, meta, desc);
  const actions = document.createElement("div");
  actions.className = "admin-item-actions";
  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "btn btn-secondary btn-sm";
  editBtn.textContent = "Edit";
  editBtn.addEventListener("click", () => onEditMovie(movie));
  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "btn btn-danger";
  deleteBtn.textContent = "Delete";
  deleteBtn.addEventListener("click", () => onDeleteMovie(movie.id, movie.name, deleteBtn));
  actions.append(editBtn, deleteBtn);
  card.append(poster, content, actions);
  return card;
}
let editingMovieId = null;

function beginMovieEdit(movie) {
  const fields = {
    "movie-name": movie.name, "movie-category": movie.category,
    "movie-category-label": movie.categoryLabel, "movie-director": movie.director,
    "movie-price": movie.price, "movie-year": movie.year,
    "movie-duration-minutes": movie.durationMinutes, "movie-rating": movie.rating,
    "movie-mood": movie.mood, "movie-style": movie.style,
    "movie-image": movie.image, "movie-description": movie.description
  };
  Object.entries(fields).forEach(([id, value]) => {
    const field = document.getElementById(id);
    if (field) field.value = value == null ? "" : String(value);
  });
  editingMovieId = movie.id;
  const heading = document.getElementById("movie-form-heading");
  const submit = document.getElementById("add-movie-btn");
  const cancel = document.getElementById("cancel-edit-btn");
  if (heading) heading.textContent = "Edit Movie Card";
  if (submit) submit.textContent = "Save Movie Changes";
  if (cancel) cancel.classList.remove("is-hidden");
  document.getElementById("add-movie-form").scrollIntoView({ behavior: "smooth", block: "start" });
}

function resetMovieEditMode(form) {
  editingMovieId = null;
  if (form) form.reset();
  const heading = document.getElementById("movie-form-heading");
  const submit = document.getElementById("add-movie-btn");
  const cancel = document.getElementById("cancel-edit-btn");
  if (heading) heading.textContent = "Add a Movie Card";
  if (submit) submit.textContent = "Add Movie Card";
  if (cancel) cancel.classList.add("is-hidden");
}
async function loadAdminMoviesList() {
  const statusEl = document.getElementById("admin-movies-status");
  const listEl = document.getElementById("admin-movies-list");
  if (!listEl || typeof fetchMoviesFromApi !== "function") {
    return;
  }

  setBannerState(statusEl, "Loading movie cards...", "info");
  listEl.replaceChildren();

  async function handleDeleteMovie(movieId, movieName, buttonEl) {
    buttonEl.disabled = true;
    buttonEl.textContent = "Deleting...";

    try {
      const response = await fetch(`/api/movies/${encodeURIComponent(movieId)}`, {
        method: "DELETE"
      });

      if (!response.ok) {
        const msg = await readErrorMessage(response, `Failed to delete "${movieName}" (HTTP ${response.status}).`);
        throw new Error(msg);
      }

      await loadAdminMoviesList();
    } catch (error) {
      setBannerState(statusEl, error.message || "Could not delete movie card.", "error");
      buttonEl.disabled = false;
      buttonEl.textContent = "Delete";
    }
  }

  function handleEditMovie(movie) { beginMovieEdit(movie); }

  try {
    const movies = await fetchMoviesFromApi();
    if (movies.length === 0) {
      setBannerState(statusEl, "No movies in the database yet. Add one using the form.", "info");
      return;
    }

    setBannerState(statusEl, "", "info");
    movies.forEach((movie) => {
      listEl.appendChild(createAdminMovieElement(movie, handleEditMovie, handleDeleteMovie));
    });
  } catch (error) {
    setBannerState(statusEl, error.message || "Could not load movie cards from the server.", "error");
  }
}

function initAddMovieForm() {
  const form = document.getElementById("add-movie-form");
  const submitBtn = document.getElementById("add-movie-btn");
  const errorBox = document.getElementById("add-movie-error");
  const successBox = document.getElementById("add-movie-success");

  if (!form || !errorBox || !successBox) {
    return;
  }

  function showFormError(message) {
    errorBox.textContent = message;
    errorBox.classList.add("is-visible");
    successBox.textContent = "";
    successBox.classList.remove("is-visible");
  }

  function showFormSuccess(message) {
    successBox.textContent = message;
    successBox.classList.add("is-visible");
    errorBox.textContent = "";
    errorBox.classList.remove("is-visible");
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = document.getElementById("movie-name").value.trim();
    const category = document.getElementById("movie-category").value;
    const categoryLabel = document.getElementById("movie-category-label").value.trim();
    const director = document.getElementById("movie-director").value.trim();
    const price = Number(document.getElementById("movie-price").value);
    const year = Number(document.getElementById("movie-year").value);
    const durationMinutes = Number(document.getElementById("movie-duration-minutes").value);
    const rating = document.getElementById("movie-rating").value.trim() || "12+";
    const mood = document.getElementById("movie-mood").value;
    const style = document.getElementById("movie-style").value;
    const image = document.getElementById("movie-image").value.trim();
    const description = document.getElementById("movie-description").value.trim();

    if (name === "") {
      showFormError("Please enter a movie title.");
      return;
    }
    if (director === "") {
      showFormError("Please enter the director's name.");
      return;
    }
    if (!Number.isInteger(price) || price <= 0) {
      showFormError("Price must be a positive whole number.");
      return;
    }
    if (!Number.isInteger(year) || year < 1895 || year > 2100) {
      showFormError("Please enter a valid release year.");
      return;
    }
    if (!Number.isInteger(durationMinutes) || durationMinutes <= 0 || durationMinutes > 600) {
      showFormError("Duration must be between 1 and 600 minutes.");
      return;
    }
    if (description === "") {
      showFormError("Please enter a short description.");
      return;
    }

    const payload = {
      name,
      category,
      categoryLabel,
      director,
      price,
      year,
      durationMinutes,
      duration: `${durationMinutes} min`,
      rating,
      mood,
      style,
      image,
      description
    };

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Adding Movie...";
    }

    try {
      const isEditing = editingMovieId !== null;
      const endpoint = isEditing ? "/api/movies/" + encodeURIComponent(editingMovieId) : "/api/movies";
      const response = await fetch(endpoint, {
        method: isEditing ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const msg = await readErrorMessage(response, `Failed to add movie (HTTP ${response.status}).`);
        showFormError(msg);
        return;
      }

      const created = await response.json();
      showFormSuccess((isEditing ? "Updated " : "Added ") + "\"" + created.name + "\" (" + created.categoryLabel + ") in the catalog.");
      resetMovieEditMode(form);
      await loadAdminMoviesList();
    } catch (_networkError) {
      showFormError("Could not reach the server. Please verify the backend is running.");
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = editingMovieId === null ? "Add Movie Card" : "Save Movie Changes";
      }
    }
  });
}

function initTmdbImportForm() {
  const form = document.getElementById("tmdb-import-form");
  const idField = document.getElementById("tmdb-movie-id");
  const status = document.getElementById("tmdb-import-status");
  if (!form || !idField || !status) return;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    status.textContent = "Importing movie from TMDB...";
    status.classList.remove("status-banner--error", "is-hidden");
    try {
      const response = await fetch("/api/tmdb/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tmdbId: Number(idField.value) })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "TMDB import failed.");
      status.textContent = data.message || "Movie imported from TMDB.";
      idField.value = "";
      await loadAdminMoviesList();
    } catch (error) {
      status.textContent = error.message || "TMDB import failed.";
      status.classList.add("status-banner--error");
    }
  });
}
function initAdminPage() {
  const refreshBookingsBtn = document.getElementById("refresh-bookings-btn");
  const refreshMoviesBtn = document.getElementById("refresh-movies-btn");

  if (refreshBookingsBtn) {
    refreshBookingsBtn.addEventListener("click", loadBookingsList);
  }
  if (refreshMoviesBtn) {
    refreshMoviesBtn.addEventListener("click", loadAdminMoviesList);
  }

  const cancelEditBtn = document.getElementById("cancel-edit-btn");
  if (cancelEditBtn) cancelEditBtn.addEventListener("click", () => resetMovieEditMode(document.getElementById("add-movie-form")));
  initAddMovieForm();
  initTmdbImportForm();
  loadBookingsList();
  loadAdminMoviesList();
}

initAdminPage();



