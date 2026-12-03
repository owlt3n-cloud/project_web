function initCinemaSlider() {
  const slider = document.getElementById("cinema-slider");
  if (!slider) return;

  const slides = Array.from(slider.querySelectorAll(".slide"));
  const prevBtn = document.getElementById("slider-prev");
  const nextBtn = document.getElementById("slider-next");
  const dotsContainer = document.getElementById("slider-dots");
  const counter = document.getElementById("slider-counter");

  if (slides.length !== 5 || !prevBtn || !nextBtn || !dotsContainer || !counter) return;

  let currentIndex = 0;
  const dots = slides.map((_, index) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "slider-dot";
    dot.setAttribute("aria-label", `Go to slide ${index + 1}`);
    dot.addEventListener("click", () => showSlide(index));
    dotsContainer.appendChild(dot);
    return dot;
  });

  function showSlide(index) {
    currentIndex = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => slide.classList.toggle("is-active", i === currentIndex));
    dots.forEach((dot, i) => dot.classList.toggle("is-active", i === currentIndex));
    counter.textContent = `${currentIndex + 1} / ${slides.length}`;
  }

  prevBtn.addEventListener("click", () => showSlide(currentIndex - 1));
  nextBtn.addEventListener("click", () => showSlide(currentIndex + 1));
  document.addEventListener("keydown", (event) => {
    if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) return;
    if (event.key === "ArrowLeft") showSlide(currentIndex - 1);
    if (event.key === "ArrowRight") showSlide(currentIndex + 1);
  });

  showSlide(0);
}

function initScrollToTop() {
  const button = document.getElementById("scroll-top-btn");
  if (!button) return;

  function updateVisibility() {
    button.classList.toggle("is-visible", window.scrollY > 300);
  }

  window.addEventListener("scroll", updateVisibility);
  button.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
  updateVisibility();
}

initCinemaSlider();
initScrollToTop();
