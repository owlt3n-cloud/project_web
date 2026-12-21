/*
   E7  Live cost calculator | E8  FAQ Accordion | Watchlist summary from server API
*/

const TICKET_LIMITS = {
  min: 1,
  max: 10
};

// E7  Ticket & Snack Cost Calculator
function initTicketCalculator() {
  const calcForm = document.getElementById("calc-form");
  const formatSelect = document.getElementById("calc-format");
  const qtyInput = document.getElementById("calc-qty");
  const qtyErrorEl = document.getElementById("calc-qty-error");
  const addonInputs = document.querySelectorAll(".calc-addon");
  const totalEl = document.getElementById("calc-total");
  const breakdownEl = document.getElementById("calc-breakdown");
  const extrasListEl = document.getElementById("calc-extras-list");

  if (!calcForm || !formatSelect || !qtyInput || !totalEl || !breakdownEl) {
    return;
  }

  function showQuantityMessage(message) {
    qtyInput.classList.toggle("is-invalid", message !== "");
    if (qtyErrorEl) {
      qtyErrorEl.textContent = message;
    }
  }

  function readTicketQuantity() {
    const typedValue = qtyInput.value.trim();
    const quantity = Number(typedValue);

    if (typedValue === "" || !Number.isInteger(quantity)) {
      showQuantityMessage("Enter a whole number of tickets.");
      return TICKET_LIMITS.min;
    }

    if (quantity < TICKET_LIMITS.min) {
      showQuantityMessage(`You need at least ${TICKET_LIMITS.min} ticket.`);
      return TICKET_LIMITS.min;
    }

    if (quantity > TICKET_LIMITS.max) {
      showQuantityMessage(`One order can have up to ${TICKET_LIMITS.max} tickets. Total is shown for ${TICKET_LIMITS.max}.`);
      return TICKET_LIMITS.max;
    }

    showQuantityMessage("");
    return quantity;
  }

  function getSelectedExtras(quantity) {
    const checkedInputs = Array.from(addonInputs).filter((checkbox) => checkbox.checked);

    return checkedInputs.map((checkbox) => {
      const addonPrice = Number(checkbox.dataset.price) || 0;
      const isPerTicket = checkbox.dataset.perTicket === "true";

      return {
        name: checkbox.dataset.name,
        cost: isPerTicket ? addonPrice * quantity : addonPrice,
        note: isPerTicket ? `× ${quantity}` : "one per order"
      };
    });
  }

  function renderExtrasList(extras) {
    if (!extrasListEl) {
      return;
    }

    extrasListEl.replaceChildren();

    extras.forEach((extra) => {
      const line = document.createElement("li");
      line.textContent = `${extra.name} (${extra.note}): ${formatPriceKzt(extra.cost)}`;
      extrasListEl.appendChild(line);
    });
  }

  function calculateTotal() {
    const unitPrice = Number(formatSelect.value) || 0;
    const quantity = readTicketQuantity();
    const extras = getSelectedExtras(quantity);

    const ticketsSubtotal = unitPrice * quantity;
    const extrasTotal = extras.reduce((sum, extra) => sum + extra.cost, 0);
    const noun = quantity === 1 ? "ticket" : "tickets";

    totalEl.textContent = formatPriceKzt(ticketsSubtotal + extrasTotal);
    breakdownEl.textContent = `${quantity} ${noun} × ${formatPriceKzt(unitPrice)} = ${formatPriceKzt(ticketsSubtotal)}`;
    renderExtrasList(extras);
  }

  calcForm.addEventListener("input", calculateTotal);
  calcForm.addEventListener("submit", (event) => event.preventDefault());
  calculateTotal();
}

// Displays saved watchlist movie titles read from localStorage + matched against /api/movies
async function renderWatchlistSummary() {
  const listEl = document.getElementById("saved-watchlist-list");
  if (!listEl || typeof fetchMoviesFromApi !== "function") {
    return;
  }

  function setSingleMessage(text) {
    listEl.replaceChildren();
    const item = document.createElement("li");
    item.textContent = text;
    listEl.appendChild(item);
  }

  const savedIds = getSavedMovieIds();
  if (savedIds.length === 0) {
    setSingleMessage("No movies saved yet. Visit Movies to add films to your watchlist.");
    return;
  }

  setSingleMessage("Loading saved watchlist movies...");

  try {
    const movies = await fetchMoviesFromApi();
    const savedMovies = movies.filter((movie) => savedIds.includes(movie.id));
    if (savedMovies.length === 0) {
      setSingleMessage("Saved movies could not be matched in the current catalog.");
      return;
    }

    listEl.replaceChildren();
    savedMovies.forEach((movie) => {
      const item = document.createElement("li");
      item.textContent = `${movie.name} (${movie.categoryLabel} · ${formatPriceKzt(movie.price)})`;
      listEl.appendChild(item);
    });
  } catch (_error) {
    setSingleMessage("Could not load saved watchlist details from the server.");
  }
}

// E8  FAQ Accordion
function initFaqAccordion() {
  const accordion = document.getElementById("faq-accordion");
  if (!accordion) {
    return;
  }

  const items = Array.from(accordion.querySelectorAll(".faq-item"));
  const buttons = items.map((item) => item.querySelector(".faq-question"));

  function setFaqItemOpen(item, isOpen) {
    const button = item.querySelector(".faq-question");
    const icon = item.querySelector(".faq-icon");

    item.classList.toggle("is-open", isOpen);
    button.setAttribute("aria-expanded", String(isOpen));
    icon.textContent = isOpen ? "−" : "+";
  }

  items.forEach((item, index) => {
    const button = buttons[index];

    button.addEventListener("click", () => {
      const wasOpen = item.classList.contains("is-open");

      items.forEach((otherItem) => setFaqItemOpen(otherItem, false));

      if (!wasOpen) {
        setFaqItemOpen(item, true);
      }
    });

    button.addEventListener("keydown", (event) => {
      let targetIndex = -1;

      if (event.key === "ArrowDown") {
        targetIndex = (index + 1) % buttons.length;
      } else if (event.key === "ArrowUp") {
        targetIndex = (index - 1 + buttons.length) % buttons.length;
      } else if (event.key === "Home") {
        targetIndex = 0;
      } else if (event.key === "End") {
        targetIndex = buttons.length - 1;
      }

      if (targetIndex !== -1) {
        event.preventDefault();
        buttons[targetIndex].focus();
      }
    });
  });
}

initTicketCalculator();
renderWatchlistSummary();
initFaqAccordion();
