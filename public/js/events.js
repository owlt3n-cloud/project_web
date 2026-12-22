
function initCountdownTimer() {
  const daysEl = document.getElementById("cd-days");
  const hoursEl = document.getElementById("cd-hours");
  const minutesEl = document.getElementById("cd-minutes");
  const secondsEl = document.getElementById("cd-seconds");
  const statusEl = document.getElementById("countdown-status");

  if (!daysEl || !hoursEl || !minutesEl || !secondsEl) return;

  const targetDate = new Date("2027-05-15T19:00:00+05:00");
  let timerId = null;

  function padTwo(value) {
    return String(value).padStart(2, "0");
  }

  function updateCountdown() {
    const diffMs = targetDate.getTime() - new Date().getTime();

    if (diffMs <= 0) {
      daysEl.textContent = "00";
      hoursEl.textContent = "00";
      minutesEl.textContent = "00";
      secondsEl.textContent = "00";

      if (statusEl) {
        statusEl.textContent =
          "Premiere Night is live right now in Hall 1!";
      }

      if (timerId !== null) clearInterval(timerId);
      return;
    }

    const totalSeconds = Math.floor(diffMs / 1000);

    daysEl.textContent = padTwo(Math.floor(totalSeconds / 86400));
    hoursEl.textContent = padTwo(
      Math.floor((totalSeconds % 86400) / 3600)
    );
    minutesEl.textContent = padTwo(
      Math.floor((totalSeconds % 3600) / 60)
    );
    secondsEl.textContent = padTwo(totalSeconds % 60);
  }

  updateCountdown();
  timerId = setInterval(updateCountdown, 1000);
}

function initEventModal(events) {
  const modal = document.getElementById("event-modal");
  const closeBtn = document.getElementById("modal-close-btn");
  const titleEl = document.getElementById("modal-title");
  const metaEl = document.getElementById("modal-meta");
  const descEl = document.getElementById("modal-description");
  const listEl = document.getElementById("modal-highlights");
  const grid = document.getElementById("events-grid");

  if (!modal || !closeBtn || !titleEl ||
      !metaEl || !descEl || !listEl || !grid) return;

  modal.setAttribute("aria-describedby", "modal-description");

  let lastTriggerButton = null;

  function openModal(eventId, triggerButton) {
    const details = events.find(
      (item) => item.id === eventId
    );

    if (!details) return;

    lastTriggerButton = triggerButton;

    titleEl.textContent = details.title;
    descEl.textContent = details.description;

    metaEl.replaceChildren();

    [details.dateLabel, details.hall, details.price]
      .forEach((value) => {
        const span = document.createElement("span");
        span.textContent = value;
        metaEl.appendChild(span);
      });

    listEl.replaceChildren();

    const highlights = Array.isArray(details.highlights)
      ? details.highlights
      : [];

    highlights.forEach((itemText) => {
      const li = document.createElement("li");
      li.textContent = itemText;
      listEl.appendChild(li);
    });

    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");

    closeBtn.focus();
  }

  function closeModal() {
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");

    if (lastTriggerButton) {
      lastTriggerButton.focus();
    }
  }

  grid.addEventListener("click", (event) => {
    const button = event.target.closest(".open-modal-btn");

    if (!button || !grid.contains(button)) return;

    openModal(Number(button.dataset.eventId), button);
  });

  closeBtn.addEventListener("click", closeModal);

  modal.addEventListener("click", (event) => {
    if (event.target === modal) closeModal();
  });

  document.addEventListener("keydown", (event) => {
    if (!modal.classList.contains("is-open")) return;

    if (event.key === "Escape") {
      closeModal();
      return;
    }

    if (event.key === "Tab") {
      const focusableElements = modal.querySelectorAll(
        'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );

      if (focusableElements.length === 0) return;

      const firstElement = focusableElements[0];
      const lastElement =
        focusableElements[focusableElements.length - 1];

      if (
        event.shiftKey &&
        document.activeElement === firstElement
      ) {
        event.preventDefault();
        lastElement.focus();
      } else if (
        !event.shiftKey &&
        document.activeElement === lastElement
      ) {
        event.preventDefault();
        firstElement.focus();
      }
    }
  });
}

function renderEvents(events) {
  const grid = document.getElementById("events-grid");
  const status = document.getElementById("events-status");

  if (!grid || !status) return;

  grid.replaceChildren();

  if (events.length === 0) {
    status.textContent = "There are no upcoming events.";
    return;
  }

  events.forEach((event) => {
    const card = document.createElement("article");
    card.className = "event-card";

    const image = document.createElement("img");
    image.src = event.image;
    image.alt = event.title + " event preview";
    image.loading = "lazy";

    const body = document.createElement("div");
    body.className = "event-card-body";

    const date = document.createElement("span");
    date.className = "event-date";
    date.textContent =
      event.dateLabel + " · " + event.hall;

    const title = document.createElement("h3");
    title.textContent = event.title;

    const description = document.createElement("p");
    description.textContent = event.cardDescription;

    const actions = document.createElement("div");

    const button = document.createElement("button");
    button.type = "button";
    button.className = "btn btn-primary open-modal-btn";
    button.dataset.eventId = String(event.id);
    button.textContent = "View Details";

    actions.appendChild(button);
    body.append(date, title, description, actions);
    card.append(image, body);

    grid.appendChild(card);
  });

  status.textContent =
    "Showing " + events.length +
    (events.length === 1 ? " event" : " events");
}

async function loadEvents() {
  const status = document.getElementById("events-status");

  try {
    const response = await fetch("/api/events");

    if (!response.ok) {
      throw new Error(
        "Could not load events (HTTP " + response.status + ")."
      );
    }

    const events = await response.json();

    if (!Array.isArray(events)) {
      throw new Error("Unexpected event list format.");
    }

    renderEvents(events);
    initEventModal(events);

  } catch (error) {
    if (status) {
      status.textContent =
        error.message || "Could not load events from PostgreSQL.";

      status.classList.add("status-banner--error");
    }
  }
}

initCountdownTimer();
loadEvents();
