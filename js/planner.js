/* =========================================================
   Planner page features (planner.html)
   E7 · Live cost calculator | E8 · FAQ Accordion
   ========================================================= */

const TICKET_LIMITS = {
  min: 1,
  max: 12
};

// E7 · Ticket & Snack Cost Calculator: updates total live on every input event
function initTicketCalculator() {
  const calcForm = document.getElementById("calc-form");
  const formatSelect = document.getElementById("calc-format");
  const qtyInput = document.getElementById("calc-qty");
  const qtyErrorEl = document.getElementById("calc-qty-error");
  const addonInputs = document.querySelectorAll(".calc-addon");
  const totalEl = document.getElementById("calc-total");
  const breakdownEl = document.getElementById("calc-breakdown");

  if (!calcForm || !formatSelect || !qtyInput || !totalEl || !breakdownEl) {
    return;
  }

  // Shows a message next to the quantity field, or clears it when the text is empty
  function showQuantityMessage(message) {
    qtyInput.classList.toggle("is-invalid", message !== "");
    if (qtyErrorEl) {
      qtyErrorEl.textContent = message;
    }
  }

  // Reads the ticket quantity; a wrong value gets a message and is replaced by the nearest allowed one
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

  function calculateTotal() {
    const unitPrice = Number(formatSelect.value) || 0;
    const quantity = readTicketQuantity();

    const ticketsSubtotal = unitPrice * quantity;
    let addonsTotal = 0;

    addonInputs.forEach((checkbox) => {
      if (checkbox.checked) {
        const addonPrice = Number(checkbox.dataset.price) || 0;
        const isPerTicket = checkbox.dataset.perTicket === "true";
        addonsTotal += isPerTicket ? addonPrice * quantity : addonPrice;
      }
    });

    const grandTotal = ticketsSubtotal + addonsTotal;
    const noun = quantity === 1 ? "ticket" : "tickets";

    totalEl.textContent = formatPriceKzt(grandTotal);
    breakdownEl.textContent = `${quantity} ${noun} × ${formatPriceKzt(unitPrice)} + ${formatPriceKzt(addonsTotal)} extras`;
  }

  calcForm.addEventListener("input", calculateTotal);
  calculateTotal();
}

// Displays saved watchlist movie titles read from localStorage
function renderWatchlistSummary() {
  const listEl = document.getElementById("saved-watchlist-list");
  if (!listEl || typeof MOVIES_DATA === "undefined") {
    return;
  }

  const savedIds = getSavedMovieIds();
  listEl.replaceChildren();

  if (savedIds.length === 0) {
    const emptyItem = document.createElement("li");
    emptyItem.textContent = "No movies saved yet. Visit Movies to add films to your watchlist.";
    listEl.appendChild(emptyItem);
    return;
  }

  const savedMovies = MOVIES_DATA.filter((movie) => savedIds.includes(movie.id));
  savedMovies.forEach((movie) => {
    const item = document.createElement("li");
    item.textContent = `${movie.name} (${movie.categoryLabel} · ${formatPriceKzt(movie.price)})`;
    listEl.appendChild(item);
  });
}

// E8 · FAQ Accordion: clicking a question opens its answer and closes all other items
function initFaqAccordion() {
  const accordion = document.getElementById("faq-accordion");
  if (!accordion) {
    return;
  }

  const items = Array.from(accordion.querySelectorAll(".faq-item"));

  items.forEach((item) => {
    const button = item.querySelector(".faq-question");
    if (!button) {
      return;
    }

    button.addEventListener("click", () => {
      const wasOpen = item.classList.contains("is-open");

      items.forEach((otherItem) => {
        otherItem.classList.remove("is-open");
        const otherBtn = otherItem.querySelector(".faq-question");
        const otherIcon = otherItem.querySelector(".faq-icon");
        if (otherBtn) {
          otherBtn.setAttribute("aria-expanded", "false");
        }
        if (otherIcon) {
          otherIcon.textContent = "+";
        }
      });

      if (!wasOpen) {
        item.classList.add("is-open");
        button.setAttribute("aria-expanded", "true");
        const icon = item.querySelector(".faq-icon");
        if (icon) {
          icon.textContent = "−";
        }
      }
    });
  });
}

initTicketCalculator();
renderWatchlistSummary();
initFaqAccordion();
