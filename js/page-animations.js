(function () {
  const items = document.querySelectorAll("[data-animate]");

  if (!items.length) {
    return;
  }

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function notifyAnimateInTargets(el) {
    el.dispatchEvent(new CustomEvent("animate-in"));

    const diagram = el.querySelector("#oak-diagram-container");
    if (diagram) {
      diagram.dispatchEvent(new CustomEvent("animate-in"));
    }
  }

  function reveal(el, delayOverride) {
    const delay =
      delayOverride !== undefined ? delayOverride : Number(el.dataset.delay || 0) / 2;
    el.style.setProperty("--animate-delay", "0ms");

    if (reducedMotion) {
      el.classList.add("is-visible");
      notifyAnimateInTargets(el);
      return;
    }

    window.setTimeout(() => {
      el.classList.add("is-visible");
      notifyAnimateInTargets(el);
    }, delay);
  }

  function revealAll(root) {
    const scope = root || document;
    scope.querySelectorAll("[data-animate]").forEach((el, index) => {
      if (el.closest("[hidden]")) {
        return;
      }

      if (el.classList.contains("is-visible")) {
        return;
      }

      const delay =
        (el.dataset.delay !== undefined ? Number(el.dataset.delay) : index * 80) / 2;
      reveal(el, delay);
    });
  }

  function resetAll(root) {
    (root || document).querySelectorAll("[data-animate].is-visible").forEach((el) => {
      el.classList.remove("is-visible");
    });
  }

  window.PageAnimations = { revealAll, resetAll, reveal };

  function initScrollReveal() {
    const sections = document.querySelectorAll("[data-scroll-reveal]");

    if (!sections.length) {
      return false;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) {
            return;
          }

          reveal(entry.target);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" }
    );

    sections.forEach((section) => observer.observe(section));
    return true;
  }

  function initStandaloneAnimations() {
    if (initScrollReveal()) {
      return;
    }

    revealAll();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initStandaloneAnimations);
  } else {
    initStandaloneAnimations();
  }
})();
