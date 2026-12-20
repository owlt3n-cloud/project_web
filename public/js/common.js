/*
   R1  Burger menu | R2  Dark / light theme | Watchlist badge sync | Scroll to top | API fetch helper
*/

const STORAGE_KEYS = {
  theme: "theme",
  savedMovies: "savedMovies"
};

// R1  Burger menu
function initBurgerMenu() {
  const burgerBtn = document.getElementById("burger-btn");
  const navMenu = document.getElementById("nav-menu");

  if (!burgerBtn || !navMenu) {
    return;
  }

  burgerBtn.addEventListener("click", () => {
    const isOpen = navMenu.classList.toggle("open");
    burgerBtn.setAttribute("aria-expanded", String(isOpen));
  });

  const navLinks = navMenu.querySelectorAll(".nav-link");
  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      navMenu.classList.remove("open");
      burgerBtn.setAttribute("aria-expanded", "false");
    });
  });
}

// R2  Dark / light theme
function initThemeToggle() {
  const themeBtn = document.getElementById("theme-toggle");
  const savedTheme = localStorage.getItem(STORAGE_KEYS.theme);

  if (savedTheme === "dark") {
    document.body.classList.add("dark");
  }

  updateThemeButtonLabel(themeBtn);

  if (!themeBtn) {
    return;
  }

  themeBtn.addEventListener("click", () => {
    const isDark = document.body.classList.toggle("dark");
    localStorage.setItem(STORAGE_KEYS.theme, isDark ? "dark" : "light");
    updateThemeButtonLabel(themeBtn);
  });
}

function updateThemeButtonLabel(themeBtn) {
  if (!themeBtn) {
    return;
  }

  const isDark = document.body.classList.contains("dark");
  themeBtn.textContent = isDark ? "☀ Light" : "☾ Dark";
  themeBtn.setAttribute("aria-pressed", String(isDark));
}

// Scroll-to-top button shared across all pages
function initScrollToTop() {
  const button = document.getElementById("scroll-top-btn");
  if (!button) {
    return;
  }

  function updateVisibility() {
    if (window.scrollY > 300) {
      button.classList.add("is-visible");
    } else {
      button.classList.remove("is-visible");
    }
  }

  window.addEventListener("scroll", updateVisibility);
  button.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  updateVisibility();
}

// Reads saved movie IDs from localStorage safely
function getSavedMovieIds() {
  const raw = localStorage.getItem(STORAGE_KEYS.savedMovies);
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

// Updates the Watchlist counter badge shown in the header on every page
function updateSavedBadge() {
  const countEl = document.getElementById("saved-count");
  if (!countEl) {
    return;
  }

  const savedIds = getSavedMovieIds();
  countEl.textContent = String(savedIds.length);
}

// Formats ticket prices in Kazakhstani Tenge (KZT)
function formatPriceKzt(amount) {
  return `${Number(amount).toLocaleString("en-US")} KZT`;
}

// Fetches all movies from the backend API
async function fetchMoviesFromApi() {
  const response = await fetch("/api/movies");
  if (!response.ok) {
    let errorMessage = `Failed to load movies (HTTP ${response.status})`;
    try {
      const errorData = await response.json();
      if (errorData && errorData.error) {
        errorMessage = errorData.error;
      }
    } catch (_parseError) {
      // Keep default status message when body is not JSON
    }
    throw new Error(errorMessage);
  }

  const data = await response.json();
  if (!Array.isArray(data)) {
    throw new Error("Server returned an unexpected movie list format.");
  }

  return data;
}

initBurgerMenu();
initThemeToggle();
initScrollToTop();
updateSavedBadge();
