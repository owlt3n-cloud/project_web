/* =========================================================
   Home page features (index.html)
   E1 · Image gallery / slider | E2 · Scroll-to-top button
   ========================================================= */

// E1 · Image gallery / slider: cycles slides via buttons, dots, and keyboard arrow keys with looping
function initCinemaSlider() {
  const slider = document.getElementById("cinema-slider");
  if (!slider) {
    return;
  }

  const slides = Array.from(slider.querySelectorAll(".slide"));
  const prevBtn = document.getElementById("slider-prev");
  const nextBtn = document.getElementById("slider-next");
  const dotsContainer = document.getElementById("slider-dots");
  const counterEl = document.getElementById("slider-counter");

  if (slides.length === 0 || !prevBtn || !nextBtn || !dotsContainer || !counterEl) {
    return;
  }

  let currentIndex = 0;
  const dotButtons = [];

  slides.forEach((_, index) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "slider-dot";
    dot.setAttribute("aria-label", `Go to slide ${index + 1}`);
    dot.addEventListener("click", () => {
      showSlide(index);
    });
    dotsContainer.appendChild(dot);
    dotButtons.push(dot);
  });

  function showSlide(targetIndex) {
    currentIndex = (targetIndex + slides.length) % slides.length;

    slides.forEach((slide, index) => {
      slide.classList.toggle("is-active", index === currentIndex);
    });

    dotButtons.forEach((dot, index) => {
      dot.classList.toggle("is-active", index === currentIndex);
    });

    counterEl.textContent = `${currentIndex + 1} / ${slides.length}`;
  }

  prevBtn.addEventListener("click", () => {
    showSlide(currentIndex - 1);
  });

  nextBtn.addEventListener("click", () => {
    showSlide(currentIndex + 1);
  });

  document.addEventListener("keydown", (event) => {
    const activeTag = document.activeElement ? document.activeElement.tagName : "";
    if (activeTag === "INPUT" || activeTag === "TEXTAREA" || activeTag === "SELECT") {
      return;
    }

    if (event.key === "ArrowLeft") {
      showSlide(currentIndex - 1);
    } else if (event.key === "ArrowRight") {
      showSlide(currentIndex + 1);
    }
  });

  showSlide(0);
}

// E2 · Scroll-to-top button: reveals button after scrolling down and scrolls smoothly to top
function initScrollToTop() {
  const scrollBtn = document.getElementById("scroll-top-btn");
  if (!scrollBtn) {
    return;
  }

  function updateVisibility() {
    const shouldShow = window.scrollY > 300;
    scrollBtn.classList.toggle("is-visible", shouldShow);
  }

  window.addEventListener("scroll", updateVisibility);

  scrollBtn.addEventListener("click", () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  });

  updateVisibility();
}

initCinemaSlider();
initScrollToTop();
