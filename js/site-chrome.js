(function () {
  const skipHomeLogoAnimationKey = "oak-skip-home-logo-animation";

  function readSessionFlag(key) {
    try {
      return sessionStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function writeSessionFlag(key, value) {
    try {
      sessionStorage.setItem(key, value);
    } catch {
      // If storage is unavailable, fall back to the default animation behavior.
    }
  }

  function removeSessionFlag(key) {
    try {
      sessionStorage.removeItem(key);
    } catch {
      // If storage is unavailable, there is no marker to clean up.
    }
  }

  function isHomePath(pathname) {
    return pathname.endsWith("/") || pathname.endsWith("/index.html");
  }

  function initHomeLogoAnimation() {
    const logo = document.querySelector("[data-home-logo]");

    if (!logo) {
      return;
    }

    const shouldSkip = readSessionFlag(skipHomeLogoAnimationKey) === "1";
    removeSessionFlag(skipHomeLogoAnimationKey);

    if (!shouldSkip) {
      logo.classList.add("logo--animate");
    }
  }

  initHomeLogoAnimation();

  if ("scrollRestoration" in history) {
    history.scrollRestoration = "manual";
  }

  document.querySelectorAll('a[aria-current="page"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
    });
  });

  document.querySelectorAll("[data-scroll-top]").forEach((link) => {
    link.addEventListener("click", (event) => {
      const target = new URL(link.href, location.href);

      if (
        target.origin !== location.origin ||
        target.pathname !== location.pathname ||
        target.search !== location.search
      ) {
        return;
      }

      event.preventDefault();
      window.scrollTo(0, 0);
    });
  });

  document.querySelectorAll("a[href]").forEach((link) => {
    link.addEventListener("click", () => {
      const target = new URL(link.href, location.href);

      if (target.origin !== location.origin || !isHomePath(target.pathname)) {
        return;
      }

      if (isHomePath(location.pathname)) {
        return;
      }

      writeSessionFlag(skipHomeLogoAnimationKey, "1");
    });
  });
})();
