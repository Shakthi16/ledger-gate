// Hand-rolled coach-mark tour: five steps, one sentence each. It only opens
// from an explicit .tour-start click, never on page load. Esc closes, Tab stays
// inside the card, and the spotlight has no transition so the highlight lands
// on the real target immediately.
const STEPS = [
  { selector: ".farm-frame", title: "The topology", text: "Four origins, one coordinator, and a production deploy that needs a policy check, a collision decision, and a human gate." },
  { selector: "#decision", title: "The decision card", text: "Choose one of the two resolutions, or cancel the deploy." },
  { log: true, title: "The trace", text: "Every request, refusal and write is logged here with its origin and outcome." },
  { selector: "#ask-form", title: "The ask box", text: "Ask about the deploy, the window, or the receipt." },
  { selector: "#mode-label", title: "The mode label", text: "Open the agent runtime and its model settings here." },
];

const tour = document.querySelector("#tour");
const spot = document.querySelector("#tour-spot");
const count = document.querySelector("#tour-count");
const title = document.querySelector("#tour-title");
const text = document.querySelector("#tour-text");
const next = document.querySelector("#tour-next");
const back = document.querySelector("#tour-back");
const skip = document.querySelector("#tour-skip");
let index = 0;

function flushLayout() {
  void document.body.offsetHeight;
}

function placeCard(r) {
  const card = document.querySelector(".tour-card");
  if (!card) return;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const gap = 12;
  const margin = 12;
  const cardW = card.offsetWidth;
  const cardH = card.offsetHeight;
  const centerLeft = Math.max(margin, Math.min(vw - cardW - margin, Math.round((vw - cardW) / 2)));
  const below = r.bottom + gap;
  const above = r.top - gap - cardH;
  let top;
  let left = centerLeft;

  if (below + cardH <= vh - margin) {
    top = below;
  } else if (above >= margin) {
    top = above;
  } else {
    const leftSide = r.left - gap - cardW;
    const rightSide = r.right + gap;
    if (leftSide >= margin) {
      left = leftSide;
      top = r.top;
    } else if (rightSide + cardW <= vw - margin) {
      left = rightSide;
      top = r.top;
    } else {
      top = vh - cardH - margin;
    }
  }

  card.style.bottom = "auto";
  card.style.top = `${Math.max(margin, Math.min(vh - cardH - margin, top))}px`;
  card.style.left = `${Math.max(margin, Math.min(vw - cardW - margin, left))}px`;
  card.style.transform = "none";
}

function showStep(i) {
  index = i;
  const step = STEPS[i];
  if (!step || !tour) return;

  count.textContent = `${i + 1} of ${STEPS.length}`;
  title.textContent = step.title;
  text.textContent = step.text;
  back.disabled = i === 0;
  next.textContent = i === STEPS.length - 1 ? "Finish" : "Next";

  if (step.log) {
    document.querySelector(".log")?.classList.add("open");
    const panel = document.querySelector("#log-panel");
    if (panel) {
      panel.scrollTop = 0;
      void panel.offsetHeight;
    }
  }

  const target = step.log
    ? (document.querySelector("#agent-log li") || document.querySelector("#log-toggle") || document.querySelector("#log-panel"))
    : document.querySelector(step.selector);
  if (!target) {
    next.focus();
    return;
  }

  target.scrollIntoView({ block: "center", behavior: "auto" });
  flushLayout();

  const r = target.getBoundingClientRect();
  placeCard(r);

  const pad = 6;
  spot.style.top = `${Math.max(0, r.top - pad)}px`;
  spot.style.left = `${Math.max(0, r.left - pad)}px`;
  spot.style.width = `${Math.min(window.innerWidth, r.width + pad * 2)}px`;
  spot.style.height = `${Math.min(window.innerHeight, r.height + pad * 2)}px`;

  next.focus();
}

function openTour() {
  if (!tour) return;
  tour.hidden = false;
  showStep(0);
}

function closeTour() {
  if (!tour) return;
  tour.hidden = true;
}

skip?.addEventListener("click", closeTour);
back?.addEventListener("click", () => showStep(Math.max(0, index - 1)));
next?.addEventListener("click", () => {
  if (index === STEPS.length - 1) closeTour();
  else showStep(index + 1);
});
document.addEventListener("keydown", (event) => {
  if (tour?.hidden) return;
  if (event.key === "Escape") {
    event.preventDefault();
    closeTour();
  }
  if (event.key === "Tab") {
    const focusable = [...tour.querySelectorAll("button")].filter((el) => !el.disabled);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
});

document.querySelectorAll(".tour-start").forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    openTour();
  });
});
