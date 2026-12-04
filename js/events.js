/* =========================================================
   Events page features (events.html)
   E5 · Countdown timer | E6 · Event details modal window
   ========================================================= */

const EVENTS_DETAILS = [
  {
    title: "Midnight Sci-Fi Marathon",
    date: "Every Friday · 22:00",
    hall: "Hall 1 Grand IMAX",
    price: "4,900 KZT",
    description: "Experience two sci-fi spectacles back to back in 4K Laser projection with a 20-minute espresso intermission.",
    highlights: [
      "22:00 — Orbital Echoes (138 min) in Dolby Atmos",
      "00:20 — Complimentary double espresso & croissant break",
      "00:40 — Desert Signal (129 min) with original English audio",
      "Collectible holographic marathon ticket stub at entry"
    ]
  },
  {
    title: "Director Q&A: Winter in Almaty",
    date: "Saturday · 18:30",
    hall: "Hall 3 Art-House",
    price: "3,200 KZT",
    description: "An intimate evening screening followed by a live onstage conversation with director Madina Serikova and composer Timur Ali.",
    highlights: [
      "18:30 — Screening of Winter in Almaty (104 min)",
      "20:15 — 40-minute live audience Q&A session",
      "Acoustic violin performance of the main film theme",
      "Signed poster giveaway for five randomly selected seats"
    ]
  },
  {
    title: "Rooftop Classic Cinema Night",
    date: "Sunday · 20:30",
    hall: "Sky Terrace Open-Air",
    price: "3,500 KZT",
    description: "Watch restored cinema classics under the night sky with panoramic views over Almaty and wireless hi-fi headphones.",
    highlights: [
      "20:00 — Terrace doors open with herbal tea bar",
      "20:30 — Sunset jazz warm-up before feature projection",
      "Warm wool blankets and dual-channel wireless headphones",
      "Backup indoor Hall 2 seat guarantee in case of rain"
    ]
  },
  {
    title: "Family Animation Morning",
    date: "Saturday · 11:00",
    hall: "Hall 4 Family",
    price: "1,900 KZT",
    description: "A welcoming weekend screening designed for families with softer lighting, gentle audio levels, and creative crafts.",
    highlights: [
      "10:30 — Free origami bird workshop in the lobby",
      "11:00 — Clockwork Sparrow (96 min) screening",
      "Soft ambient aisle lighting throughout the film",
      "Kids popcorn box included with every child ticket"
    ]
  }
];

// E5 · Countdown timer: counts down every second to Almaty International Premiere Night
function initCountdownTimer() {
  const daysEl = document.getElementById("cd-days");
  const hoursEl = document.getElementById("cd-hours");
  const minutesEl = document.getElementById("cd-minutes");
  const secondsEl = document.getElementById("cd-seconds");
  const statusEl = document.getElementById("countdown-status");

  if (!daysEl || !hoursEl || !minutesEl || !secondsEl) {
    return;
  }

  const targetDate = new Date("2027-05-15T19:00:00+05:00");
  let timerId = null;

  function padTwo(value) {
    return String(value).padStart(2, "0");
  }

  function updateCountdown() {
    const now = new Date();
    const diffMs = targetDate.getTime() - now.getTime();

    if (diffMs <= 0) {
      daysEl.textContent = "00";
      hoursEl.textContent = "00";
      minutesEl.textContent = "00";
      secondsEl.textContent = "00";
      if (statusEl) {
        statusEl.textContent = "Premiere Night is live right now in Hall 1!";
      }
      if (timerId !== null) {
        clearInterval(timerId);
      }
      return;
    }

    const totalSeconds = Math.floor(diffMs / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    daysEl.textContent = padTwo(days);
    hoursEl.textContent = padTwo(hours);
    minutesEl.textContent = padTwo(minutes);
    secondsEl.textContent = padTwo(seconds);
  }

  updateCountdown();
  timerId = setInterval(updateCountdown, 1000);
}

// E6 · Modal window: opens event details and closes on close button, backdrop click, or Escape key
function initEventModal() {
  const modal = document.getElementById("event-modal");
  const closeBtn = document.getElementById("modal-close-btn");
  const titleEl = document.getElementById("modal-title");
  const metaEl = document.getElementById("modal-meta");
  const descEl = document.getElementById("modal-description");
  const listEl = document.getElementById("modal-highlights");
  const triggerButtons = document.querySelectorAll(".open-modal-btn");

  if (!modal || !closeBtn || !titleEl || !metaEl || !descEl || !listEl) {
    return;
  }

  let lastTriggerButton = null;

  function openModal(eventId, triggerButton) {
    const details = EVENTS_DETAILS[eventId];

    if (!details) {
      return;
    }

    lastTriggerButton = triggerButton;

    titleEl.textContent = details.title;
    descEl.textContent = details.description;

    metaEl.replaceChildren();
    [details.date, details.hall, details.price].forEach((text) => {
      const span = document.createElement("span");
      span.textContent = text;
      metaEl.appendChild(span);
    });

    listEl.replaceChildren();
    details.highlights.forEach((itemText) => {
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

  triggerButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const eventIndex = Number(button.dataset.eventId);
      openModal(eventIndex, button);
    });
  });

  closeBtn.addEventListener("click", closeModal);

  modal.addEventListener("click", (event) => {
    if (event.target === modal) {
      closeModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && modal.classList.contains("is-open")) {
      closeModal();
    }
  });
}

initCountdownTimer();
initEventModal();
