/* 
   R4  Form validation & POST /api/bookings | E9  Character counter | E10  Movie Finder Quiz
*/

function createBookingMovieManager() {
  let movies = [];

  function setSelectPlaceholder(selectEl, text) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = text;
    selectEl.replaceChildren(option);
  }

  function populateMovieSelect(movieList) {
    const selectEl = document.getElementById("movie-select");
    if (!selectEl) {
      return;
    }

    const previousValue = selectEl.value;
    setSelectPlaceholder(selectEl, "Choose a movie...");

    movieList.forEach((movie) => {
      const option = document.createElement("option");
      option.value = movie.name;
      option.textContent = `${movie.name} (${movie.categoryLabel} — ${formatPriceKzt(movie.price)})`;
      selectEl.appendChild(option);
    });

    if (previousValue && Array.from(selectEl.options).some((opt) => opt.value === previousValue)) {
      selectEl.value = previousValue;
    }
  }

  function setQuizStatus(message, isError) {
    const statusEl = document.getElementById("quiz-status");
    if (!statusEl) {
      return;
    }
    if (!message) {
      statusEl.textContent = "";
      statusEl.classList.add("is-hidden");
      statusEl.classList.remove("status-banner--error");
      return;
    }
    statusEl.textContent = message;
    statusEl.classList.remove("is-hidden");
    statusEl.classList.toggle("status-banner--error", Boolean(isError));
  }

  async function loadMovies() {
    const selectEl = document.getElementById("movie-select");
    if (selectEl) {
      setSelectPlaceholder(selectEl, "Loading movies...");
    }
    setQuizStatus("Loading movies from the server...", false);

    try {
      movies = await fetchMoviesFromApi();
      populateMovieSelect(movies);
      setQuizStatus("", false);
    } catch (_error) {
      movies = [];
      if (selectEl) {
        setSelectPlaceholder(selectEl, "Unable to load movies from server");
      }
      setQuizStatus("Could not load movies from the server. Make sure the backend is running.", true);
    }
  }

  return {
    getMovies: () => movies,
    loadMovies,
    setQuizStatus
  };
}

// E10 Movie Night Finder Quiz: recommends a film from the database and pre-fills form
function initMovieQuiz(movieManager) {
  const quizForm = document.getElementById("quiz-form");
  const resultBox = document.getElementById("quiz-result");
  const titleEl = document.getElementById("quiz-match-title");
  const metaEl = document.getElementById("quiz-match-meta");
  const descEl = document.getElementById("quiz-match-desc");
  const applyBtn = document.getElementById("apply-quiz-btn");
  const movieSelect = document.getElementById("movie-select");

  if (!quizForm || !resultBox || !titleEl || !metaEl || !descEl) {
    return;
  }

  let matchedMovieName = "";

  quizForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const movies = movieManager.getMovies();
    if (movies.length === 0) {
      movieManager.setQuizStatus("Movies are not loaded yet. Please start the server and reload.", true);
      return;
    }

    const moodChoice = quizForm.querySelector('input[name="mood"]:checked')?.value || "thrilling";
    const lengthChoice = quizForm.querySelector('input[name="length"]:checked')?.value || "short";
    const styleChoice = quizForm.querySelector('input[name="style"]:checked')?.value || "real";

    let bestMovie = movies[0];
    let bestScore = -1;

    movies.forEach((movie) => {
      let score = 0;
      if (movie.mood === moodChoice) {
        score += 3;
      }
      if (movie.style === styleChoice) {
        score += 2;
      }
      const isShort = movie.durationMinutes < 110;
      if ((lengthChoice === "short" && isShort) || (lengthChoice === "long" && !isShort)) {
        score += 1;
      }

      if (score > bestScore) {
        bestScore = score;
        bestMovie = movie;
      }
    });

    matchedMovieName = bestMovie.name;
    titleEl.textContent = `Recommended: ${bestMovie.name}`;
    metaEl.textContent = `${bestMovie.categoryLabel} · ${bestMovie.duration} · ${formatPriceKzt(bestMovie.price)}`;
    descEl.textContent = bestMovie.description;
    resultBox.classList.remove("is-hidden");
  });

  if (applyBtn && movieSelect) {
    applyBtn.addEventListener("click", () => {
      if (matchedMovieName === "") {
        return;
      }
      movieSelect.value = matchedMovieName;
      movieSelect.classList.remove("is-invalid");
      const movieError = document.getElementById("error-movie");
      if (movieError) {
        movieError.textContent = "";
      }
      movieSelect.focus();
    });
  }
}

// E9 · Character counter: shows "X / 300" while typing and warns near the 300-character limit
function initCharCounter() {
  const noteInput = document.getElementById("booking-note");
  const counterEl = document.getElementById("char-counter");

  if (!noteInput || !counterEl) {
    return;
  }

  const maxChars = 300;
  const warningThreshold = 250;

  function updateCounter() {
    const length = noteInput.value.length;
    const isNearLimit = length >= warningThreshold;

    counterEl.classList.toggle("is-warning", isNearLimit);
    counterEl.textContent = isNearLimit
      ? `${length} / ${maxChars} — approaching limit`
      : `${length} / ${maxChars}`;
  }

  noteInput.addEventListener("input", updateCounter);
  updateCounter();

  return updateCounter;
}

// R4 · Booking form validation + POST /api/bookings persistence
function initBookingForm(resetCounterFn) {
  const form = document.getElementById("booking-form");
  const fullNameInput = document.getElementById("full-name");
  const emailInput = document.getElementById("email");
  const phoneInput = document.getElementById("phone");
  const movieSelect = document.getElementById("movie-select");
  const dateInput = document.getElementById("screening-date");
  const ticketsInput = document.getElementById("tickets-count");
  const noteInput = document.getElementById("booking-note");
  const submitBtn = document.getElementById("booking-submit-btn");
  const successBox = document.getElementById("form-success");
  const serverErrorBox = document.getElementById("form-server-error");

  const errorMap = {
    fullName: document.getElementById("error-full-name"),
    email: document.getElementById("error-email"),
    phone: document.getElementById("error-phone"),
    movie: document.getElementById("error-movie"),
    date: document.getElementById("error-date"),
    tickets: document.getElementById("error-tickets")
  };

  if (!form || !fullNameInput || !emailInput || !phoneInput || !movieSelect || !dateInput || !ticketsInput || !successBox) {
    return;
  }

  function getLocalTodayString() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function setFieldError(inputEl, errorEl, message) {
    inputEl.classList.add("is-invalid");
    if (errorEl) {
      errorEl.textContent = message;
    }
  }

  function clearFieldError(inputEl, errorEl) {
    inputEl.classList.remove("is-invalid");
    if (errorEl) {
      errorEl.textContent = "";
    }
  }

  function showServerError(message) {
    if (!serverErrorBox) {
      return;
    }
    serverErrorBox.textContent = message;
    serverErrorBox.classList.add("is-visible");
  }

  function clearMessages() {
    successBox.classList.remove("is-visible");
    successBox.textContent = "";
    if (serverErrorBox) {
      serverErrorBox.classList.remove("is-visible");
      serverErrorBox.textContent = "";
    }
  }

  const fieldPairs = [
    [fullNameInput, errorMap.fullName],
    [emailInput, errorMap.email],
    [phoneInput, errorMap.phone],
    [movieSelect, errorMap.movie],
    [dateInput, errorMap.date],
    [ticketsInput, errorMap.tickets]
  ];

  fieldPairs.forEach(([inputEl, errorEl]) => {
    const eventName = inputEl.tagName === "SELECT" ? "change" : "input";
    inputEl.addEventListener(eventName, () => {
      clearFieldError(inputEl, errorEl);
    });
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearMessages();

    let isValid = true;

    const fullName = fullNameInput.value.trim();
    if (fullName === "") {
      setFieldError(fullNameInput, errorMap.fullName, "Please enter your name.");
      isValid = false;
    } else {
      clearFieldError(fullNameInput, errorMap.fullName);
    }

    const email = emailInput.value.trim();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!emailPattern.test(email)) {
      setFieldError(emailInput, errorMap.email, "Enter an email like name@mail.kz.");
      isValid = false;
    } else {
      clearFieldError(emailInput, errorMap.email);
    }

    const phone = phoneInput.value.trim();
    const digitsOnly = phone.replace(/\D/g, "");
    const phonePattern = /^[+\d\s()-]+$/;
    if (phone === "" || !phonePattern.test(phone) || digitsOnly.length < 10 || digitsOnly.length > 15) {
      setFieldError(phoneInput, errorMap.phone, "Enter a valid phone number like +7 701 555 0199.");
      isValid = false;
    } else {
      clearFieldError(phoneInput, errorMap.phone);
    }

    const selectedMovie = movieSelect.value;
    if (selectedMovie === "") {
      setFieldError(movieSelect, errorMap.movie, "Please choose a movie.");
      isValid = false;
    } else {
      clearFieldError(movieSelect, errorMap.movie);
    }

    const selectedDate = dateInput.value;
    const todayString = getLocalTodayString();
    if (selectedDate === "" || selectedDate < todayString) {
      setFieldError(dateInput, errorMap.date, "Choose a date from today on.");
      isValid = false;
    } else {
      clearFieldError(dateInput, errorMap.date);
    }

    const rawTickets = Number(ticketsInput.value);
    if (!Number.isInteger(rawTickets) || rawTickets < 1 || rawTickets > 10) {
      setFieldError(ticketsInput, errorMap.tickets, "Enter between 1 and 10 tickets.");
      isValid = false;
    } else {
      clearFieldError(ticketsInput, errorMap.tickets);
    }

    if (!isValid) {
      return;
    }

    const payload = {
      fullName,
      email,
      phone,
      movieName: selectedMovie,
      screeningDate: selectedDate,
      ticketsCount: rawTickets,
      note: noteInput ? noteInput.value.trim() : ""
    };

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Saving Booking...";
    }

    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      let responseData = null;
      try {
        responseData = await response.json();
      } catch (_parseError) {
        responseData = null;
      }

      if (!response.ok) {
        const message = responseData && responseData.error
          ? responseData.error
          : `Booking failed (HTTP ${response.status}).`;
        showServerError(message);
        return;
      }

      const saved = responseData || payload;
      const ticketCount = Number(saved.ticketsCount) || rawTickets;
      const ticketLabel = ticketCount === 1 ? "ticket" : "tickets";
      successBox.textContent = `Booking confirmed (#${saved.id ?? "saved"}) for ${saved.fullName}: ${ticketCount} ${ticketLabel} to "${saved.movieName}" on ${saved.screeningDate}. Confirmation sent to ${saved.email}.`;
      successBox.classList.add("is-visible");

      form.reset();
      if (typeof resetCounterFn === "function") {
        resetCounterFn();
      }
    } catch (_networkError) {
      showServerError("Could not connect to the server. Please make sure the server and database are running.");
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = "Confirm Booking";
      }
    }
  });
}

const bookingMovieManager = createBookingMovieManager();
bookingMovieManager.loadMovies();
initMovieQuiz(bookingMovieManager);
const resetCharCounter = initCharCounter();
initBookingForm(resetCharCounter);
