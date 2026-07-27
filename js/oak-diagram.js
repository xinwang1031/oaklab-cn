(function () {
  const container = document.getElementById("oak-diagram-container");

  if (!container) {
    return;
  }

  const ARROW_DRAW_MS = 1100;
  const FLOW_FADE_MS = 280;
  const FLOW_WIDTH = 14;
  const FLOW_STROKE = "rgba(255, 255, 255, 0.62)";
  const FLOW_DURATION_MS = 3000;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  let svgEl = null;
  let steps = [];
  let arrowSteps = [];
  let flowAnimations = [];
  let played = false;
  let initialized = false;
  let ready = false;
  let pendingPlay = false;
  let containerObserver = null;

  function prepareSteps(svg) {
    const elements = svg.querySelectorAll(":scope > [data-name]");
    const collected = [];

    elements.forEach((el) => {
      const dataName = el.getAttribute("data-name") || "";
      el.classList.add("oak-step");

      const isArrow = /arrow/i.test(dataName);
      const step = { el, dataName, isArrow };

      if (isArrow) {
        el.classList.add("oak-arrow");
        const tag = el.tagName.toLowerCase();
        step.shaft = tag === "path" || tag === "line" ? el : el.querySelector("path, line");
      }

      collected.push(step);
    });

    return collected;
  }

  function clearFlows() {
    flowAnimations.forEach((animation) => animation.cancel());
    flowAnimations = [];

    if (svgEl) {
      svgEl.querySelectorAll(".oak-arrow__flow").forEach((el) => el.remove());
    }
  }

  function initArrowDraw(step) {
    if (!step.shaft) {
      return;
    }

    const length = step.shaft.getTotalLength();
    step.length = length;
    step.shaft.style.transition = "none";
    step.shaft.style.strokeDasharray = `${length}`;
    step.shaft.style.strokeDashoffset = `${length}`;
  }

  function drawArrow(step) {
    if (step.shaft && step.length != null) {
      step.shaft.getBoundingClientRect();
      step.shaft.style.transition = `stroke-dashoffset ${ARROW_DRAW_MS}ms cubic-bezier(0.4, 0, 0.2, 1)`;
      step.shaft.style.strokeDashoffset = "0";
    }
  }

  function getFlowStyle(step) {
    const shaft = step.shaft;

    if (shaft?.classList.contains("cls-3") || shaft?.classList.contains("cls-6")) {
      return { stroke: "rgba(255, 255, 255, 0.9)", mixBlendMode: "normal" };
    }

    return { stroke: FLOW_STROKE, mixBlendMode: "screen" };
  }

  function startArrowFlow(step) {
    if (!step.shaft || typeof step.shaft.animate !== "function") {
      return;
    }

    const length = step.shaft.getTotalLength();
    const pulse = clamp(length * 0.16, 70, 150);
    const from = length + pulse;
    const flow = step.shaft.cloneNode(false);
    const { stroke, mixBlendMode } = getFlowStyle(step);

    flow.removeAttribute("id");
    flow.setAttribute("class", "oak-arrow__flow");
    flow.style.fill = "none";
    flow.style.stroke = stroke;
    flow.style.mixBlendMode = mixBlendMode;
    flow.style.strokeWidth = `${FLOW_WIDTH}`;
    flow.style.strokeLinecap = "round";
    flow.style.strokeDasharray = `${pulse} ${length}`;
    flow.style.strokeDashoffset = `${from}`;
    flow.style.opacity = "0";

    step.shaft.parentNode.insertBefore(flow, step.shaft.nextSibling);

    flow.getBoundingClientRect();
    flow.style.transition = `opacity ${FLOW_FADE_MS}ms ease-out`;
    flow.style.opacity = "1";

    const animation = flow.animate(
      [{ strokeDashoffset: from }, { strokeDashoffset: 0 }],
      {
        duration: FLOW_DURATION_MS,
        iterations: Infinity,
        easing: "linear",
      }
    );

    flowAnimations.push(animation);
  }

  function startFlows() {
    arrowSteps.forEach((step) => startArrowFlow(step));
  }

  function revealAll() {
    steps.forEach((step) => {
      step.el.classList.add("oak-step--visible");

      if (step.isArrow) {
        drawArrow(step);
      }
    });
  }

  function play() {
    clearFlows();
    container.classList.add("oak-diagram--no-transition");

    steps.forEach((step) => {
      step.el.classList.remove("oak-step--visible");
      if (step.isArrow && step.shaft) {
        step.shaft.style.transition = "";
        step.shaft.style.strokeDasharray = "";
        step.shaft.style.strokeDashoffset = "";
      }
    });

    container.getBoundingClientRect();
    container.classList.remove("oak-diagram--no-transition");

    if (reducedMotion) {
      steps.forEach((step) => step.el.classList.add("oak-step--visible"));
      return;
    }

    arrowSteps.forEach((step) => initArrowDraw(step));
    container.getBoundingClientRect();

    window.requestAnimationFrame(() => {
      revealAll();
      startFlows();
    });
  }

  async function loadSvg() {
    const response = await fetch("./assets/Oak.svg");
    if (!response.ok) {
      throw new Error(`Failed to load Oak.svg (${response.status})`);
    }

    const markup = await response.text();
    const parser = new DOMParser();
    const doc = parser.parseFromString(markup, "image/svg+xml");
    const svg = doc.querySelector("svg");

    if (!svg) {
      throw new Error("Oak.svg did not contain an SVG root element");
    }

    svg.removeAttribute("id");
    svg.setAttribute("class", "oak-diagram__svg h-full w-full");
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");

    container.appendChild(svg);
    return svg;
  }

  function triggerPlay() {
    if (played) {
      return;
    }

    if (!ready) {
      pendingPlay = true;
      return;
    }

    played = true;
    play();
  }

  function observeContainer() {
    if (containerObserver) {
      containerObserver.disconnect();
    }

    if (typeof IntersectionObserver === "undefined") {
      triggerPlay();
      return;
    }

    containerObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) {
            return;
          }

          containerObserver.disconnect();
          containerObserver = null;
          triggerPlay();
        });
      },
      { threshold: 0, rootMargin: "0px 0px 40% 0px" }
    );

    containerObserver.observe(container);
  }

  async function init() {
    if (initialized) {
      return;
    }
    initialized = true;

    try {
      svgEl = await loadSvg();
      steps = prepareSteps(svgEl);
      arrowSteps = steps.filter((step) => step.isArrow);

      ready = true;
      observeContainer();

      if (pendingPlay) {
        triggerPlay();
      }
    } catch (error) {
      console.error("Oak diagram animation failed:", error);
    }
  }

  function handlePageShow(event) {
    if (!event.persisted) {
      return;
    }

    played = false;
    pendingPlay = false;
    observeContainer();
  }

  container.addEventListener("animate-in", triggerPlay, { once: true });
  window.addEventListener("pageshow", handlePageShow);
  init();
})();
