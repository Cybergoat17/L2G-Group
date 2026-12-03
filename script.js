const header = document.querySelector(".site-header");
const menuToggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".primary-navigation");
const navigationLinks = [...document.querySelectorAll(".primary-navigation a[href^='#']")];
const sections = navigationLinks
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);

function closeMenu() {
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Open navigation");
  navigation.classList.remove("is-open");
  document.body.classList.remove("menu-open");
}

menuToggle.addEventListener("click", () => {
  const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isExpanded));
  menuToggle.setAttribute("aria-label", isExpanded ? "Open navigation" : "Close navigation");
  navigation.classList.toggle("is-open", !isExpanded);
  document.body.classList.toggle("menu-open", !isExpanded);
});

navigationLinks.forEach((link) => link.addEventListener("click", closeMenu));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
    closeMenu();
    menuToggle.focus();
  }
});

function updateHeader() {
  header.classList.toggle("is-scrolled", window.scrollY > 8);
}
updateHeader();
window.addEventListener("scroll", updateHeader, { passive: true });

if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach((element) => revealObserver.observe(element));

  const activeSectionObserver = new IntersectionObserver((entries) => {
    const visibleEntry = entries
      .filter((entry) => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (!visibleEntry) return;

    navigationLinks.forEach((link) => {
      const isActive = link.getAttribute("href") === `#${visibleEntry.target.id}`;
      if (isActive) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }, { rootMargin: "-25% 0px -60% 0px", threshold: [0, 0.15, 0.4] });
  sections.forEach((section) => activeSectionObserver.observe(section));
} else {
  document.querySelectorAll(".reveal").forEach((element) => element.classList.add("is-visible"));
}

const serviceCarousel = document.querySelector("#service-carousel");
const serviceList = serviceCarousel.querySelector(".service-list");
const serviceSlides = [...serviceList.querySelectorAll(".service-item")];
const serviceButtons = [...serviceCarousel.querySelectorAll(".service-pagination button")];
const servicePosition = serviceCarousel.querySelector(".service-position");
const serviceAutoStatus = serviceCarousel.querySelector(".service-auto-status");
const serviceAnnouncement = serviceCarousel.querySelector("#service-announcement");
const previousServiceButton = serviceCarousel.querySelector(".service-previous");
const nextServiceButton = serviceCarousel.querySelector(".service-next");
const rotationButton = serviceCarousel.querySelector(".service-rotation");
const serviceViewport = serviceCarousel.querySelector(".service-viewport");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let activeService = 0;
let serviceTimer;
let serviceCarouselVisible = false;
let serviceRotationPaused = prefersReducedMotion.matches;
let touchStartX = null;

function updateServiceRotationButton() {
  rotationButton.setAttribute("aria-pressed", String(serviceRotationPaused));
  rotationButton.setAttribute(
    "aria-label",
    serviceRotationPaused ? "Resume automatic service advance" : "Pause automatic service advance",
  );
  rotationButton.querySelector("span").textContent = serviceRotationPaused ? "▶" : "Ⅱ";
  serviceAutoStatus.textContent = serviceRotationPaused
    ? "PAUSED"
    : serviceCarousel.matches(":hover")
      ? "PAUSED · HOVER"
      : serviceCarousel.contains(document.activeElement)
        ? "PAUSED · FOCUS"
        : "AUTO · 5 SEC";
}

function scheduleServiceAdvance() {
  window.clearTimeout(serviceTimer);
  updateServiceRotationButton();
  if (
    serviceRotationPaused ||
    !serviceCarouselVisible ||
    document.hidden ||
    serviceCarousel.matches(":hover") ||
    serviceCarousel.contains(document.activeElement)
  ) return;

  serviceTimer = window.setTimeout(() => {
    showService(activeService + 1);
    scheduleServiceAdvance();
  }, 5000);
}

function setServiceRotationPaused(paused) {
  serviceRotationPaused = paused;
  updateServiceRotationButton();
  scheduleServiceAdvance();
}

function showService(index, { manual = false, announce = false } = {}) {
  activeService = (index + serviceSlides.length) % serviceSlides.length;
  serviceSlides.forEach((slide, slideIndex) => {
    const isActive = slideIndex === activeService;
    slide.hidden = !isActive;
    slide.inert = !isActive;
    slide.setAttribute("aria-hidden", String(!isActive));
    slide.setAttribute("aria-label", `${slideIndex + 1} of ${serviceSlides.length}: ${slide.querySelector("h3").textContent}`);
    slide.classList.toggle("is-visible", isActive);
  });
  serviceButtons.forEach((button, buttonIndex) => {
    if (buttonIndex === activeService) button.setAttribute("aria-current", "true");
    else button.removeAttribute("aria-current");
  });

  const displayIndex = String(activeService + 1).padStart(2, "0");
  servicePosition.firstChild.textContent = displayIndex + " ";
  if (announce) {
    serviceAnnouncement.textContent = `Service ${activeService + 1} of ${serviceSlides.length}: ${serviceSlides[activeService].querySelector("h3").textContent}`;
  }
  if (manual) setServiceRotationPaused(true);
}

serviceList.classList.add("is-carousel");
serviceSlides.forEach((slide) => {
  slide.setAttribute("role", "group");
  slide.setAttribute("aria-roledescription", "slide");
});
showService(Math.max(0, serviceSlides.findIndex((slide) => `#${slide.id}` === window.location.hash)));
updateServiceRotationButton();

serviceButtons.forEach((button, index) => {
  button.addEventListener("click", () => showService(index, { manual: true, announce: true }));
});
previousServiceButton.addEventListener("click", () => showService(activeService - 1, { manual: true, announce: true }));
nextServiceButton.addEventListener("click", () => showService(activeService + 1, { manual: true, announce: true }));
rotationButton.addEventListener("click", () => setServiceRotationPaused(!serviceRotationPaused));

serviceViewport.addEventListener("pointerdown", (event) => {
  touchStartX = event.pointerType === "touch" ? event.clientX : null;
});
serviceViewport.addEventListener("pointerup", (event) => {
  if (touchStartX === null) return;
  const swipeDistance = event.clientX - touchStartX;
  touchStartX = null;
  if (Math.abs(swipeDistance) < 48) return;
  showService(activeService + (swipeDistance < 0 ? 1 : -1), { manual: true, announce: true });
});
serviceViewport.addEventListener("pointercancel", () => { touchStartX = null; });

serviceCarousel.addEventListener("pointerenter", scheduleServiceAdvance);
serviceCarousel.addEventListener("pointerleave", scheduleServiceAdvance);
serviceCarousel.addEventListener("focusin", scheduleServiceAdvance);
serviceCarousel.addEventListener("focusout", () => window.setTimeout(scheduleServiceAdvance, 0));
document.addEventListener("visibilitychange", scheduleServiceAdvance);
prefersReducedMotion.addEventListener("change", (event) => {
  if (event.matches) setServiceRotationPaused(true);
});

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", () => {
    const targetIndex = serviceSlides.findIndex((slide) => `#${slide.id}` === link.getAttribute("href"));
    if (targetIndex !== -1) showService(targetIndex, { manual: true, announce: true });
  });
});
window.addEventListener("hashchange", () => {
  const targetIndex = serviceSlides.findIndex((slide) => `#${slide.id}` === window.location.hash);
  if (targetIndex !== -1) showService(targetIndex, { manual: true, announce: true });
});

if ("IntersectionObserver" in window) {
  const serviceVisibilityObserver = new IntersectionObserver(([entry]) => {
    serviceCarouselVisible = entry.isIntersecting;
    scheduleServiceAdvance();
  }, { threshold: 0.1 });
  serviceVisibilityObserver.observe(serviceCarousel);
} else {
  serviceCarouselVisible = true;
  scheduleServiceAdvance();
}

const contactForm = document.querySelector("#contact-form");
const formStatus = document.querySelector("#form-status");

contactForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!contactForm.reportValidity()) return;

  const submitButton = contactForm.querySelector('button[type="submit"]');
  const buttonLabel = submitButton.querySelector("span:first-child");
  const formValues = new FormData(contactForm);
  const subject = String(formValues.get("subject")).trim();
  const body = [
    `Name: ${String(formValues.get("name")).trim()}`,
    `Email: ${String(formValues.get("email")).trim()}`,
    `Phone: ${String(formValues.get("phone")).trim() || "Not provided"}`,
    "",
    String(formValues.get("message")).trim(),
  ].join("\n");

  submitButton.disabled = true;
  buttonLabel.textContent = "Preparing email…";
  formStatus.classList.remove("is-error");
  formStatus.textContent = "Preparing a message for your email app…";

  window.setTimeout(() => {
    try {
      const mailto = `mailto:contact@l2ggroup.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      window.location.href = mailto;
      formStatus.textContent = "Your email app should open with the message ready. If it doesn’t, email contact@l2ggroup.com directly.";
      contactForm.reset();
    } catch (error) {
      console.error("Could not prepare the contact email.", error);
      formStatus.classList.add("is-error");
      formStatus.textContent = "We couldn’t prepare the email. Please contact contact@l2ggroup.com directly.";
    } finally {
      submitButton.disabled = false;
      buttonLabel.textContent = "Prepare email";
    }
  }, 350);
});
