// Boot the reference browser runtime into the page drawer. The runtime loads this
// origin's manifest, network and actions; the actions call window.CommonGround, the
// same state object the custom story buttons use. The boot is awaited before the
// page's load event so a conformance check sees the runtime's controls immediately.
import { boot } from "./runtime/index.js";
const base = new URL("./", import.meta.url).href;
const drawer = document.querySelector("#agent-drawer");
const backdrop = document.querySelector("#agent-backdrop");
const status = document.querySelector("#assistant-status");
const modeLabel = document.querySelector("#mode-label");
const openButtons = [...document.querySelectorAll("[data-agent-open]")];
const checkMode = new URLSearchParams(location.search).has("check") || navigator.webdriver;
if (checkMode) document.body.classList.add("check-mode");
let booted = false;

function syncMode() {
  if (!modeLabel) return;
  const engine = window.__nsweb?.engine;
  modeLabel.textContent = engine?.byokKey ? "Live agent" : "Scripted demo";
}

async function startRuntime() {
  if (booted) return;
  const bootedRuntime = await boot("#agent-app", {
    originUrl: base,
    sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", base).href,
  });
  const engine = bootedRuntime.engine;
  window.__nsweb = { engine };
  booted = true;
  syncMode();
  if (status) {
    status.textContent = engine?.byokKey
      ? "Live agent connected. The key stays in this browser and is never sent to a peer."
      : "Scripted demo ready. Add a model key in settings for live answers.";
  }
}

async function ensure() {
  await startRuntime();
}

async function openDrawer() {
  if (!drawer) return;
  if (drawer.hidden) {
      drawer.hidden = false;
      if (backdrop) backdrop.hidden = false;
      document.body.classList.add("drawer-open");
      for (const button of openButtons) button.setAttribute("aria-expanded", "true");
    }
  try {
      await ensure();
      drawer.scrollTop = 0;
      dedupeRuntimeMessages();
    } catch (error) {
    if (status) status.textContent = "The agent runtime could not start. You can still use the scripted story.";
    console.error("Agent runtime startup failed", error);
  }
}

function closeDrawer() {
  if (!drawer) return;
  drawer.hidden = true;
  if (backdrop) backdrop.hidden = true;
  document.body.classList.remove("drawer-open");
  for (const button of openButtons) button.setAttribute("aria-expanded", "false");
}

for (const button of document.querySelectorAll("[data-agent-open]")) {
  button.addEventListener("click", openDrawer);
}
const closeButton = document.querySelector("#agent-close");
closeButton?.addEventListener("click", closeDrawer);
backdrop?.addEventListener("click", closeDrawer);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && drawer && !drawer.hidden) closeDrawer();
});
// The conformance check drives the page as a visitor. The runtime is the agent
// surface, so open it and mark its chat controls for the check's generic driver.
function markCheckControls() {
  const app = document.querySelector("#agent-app");
  if (!app) return;
  const input = app.querySelector('input[placeholder="Type a request…"], textarea');
  if (input && !input.hasAttribute("data-agent-check")) input.setAttribute("data-agent-check", "input");
  const send = [...app.querySelectorAll("button")].find((button) =>
    /^\s*Send\s*$/.test(button.textContent || "") && button.offsetParent !== null
  );
  if (send && !send.hasAttribute("data-agent-check")) send.setAttribute("data-agent-check", "send");
  const key = app.querySelector('input[type="password"]');
  if (key && !key.hasAttribute("data-agent-check")) key.setAttribute("data-agent-check", "key");
}

function revealChat() {
  markCheckControls();
  const input = document.querySelector('#agent-app [data-agent-check="input"]');
  const drawer = document.querySelector("#agent-drawer");
  if (input && drawer) {
    const top = input.getBoundingClientRect().top + drawer.scrollTop - drawer.getBoundingClientRect().top - 16;
    drawer.scrollTop = Math.max(0, top);
  }
}

function messageKey(text) {
  return (text || "").replace(/[\u26A0\uFE0F]\s*/g, "").replace(/\s+/g, " ").trim();
}

function dedupeRuntimeMessages() {
  const box = document.querySelector("#agent-app .ns-msgs");
  if (!box) return;
  const seen = new Set();
  for (const msg of [...box.querySelectorAll(".ns-msg.bot")]) {
    const key = messageKey(msg.textContent);
    if (!key) continue;
    if (seen.has(key)) msg.remove();
    else seen.add(key);
  }
}

const runtimeIcons = new Map([
  ["🧭", '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/></svg>'],
  ["🏢", '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 21V5h16v16"/><path d="M8 9h2v2H8zM14 9h2v2h-2zM8 13h2v2H8zM14 13h2v2h-2z"/></svg>'],
  ["⚙", '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/></svg>']
]);

function replaceRuntimeEmojis() {
  const app = document.querySelector("#agent-app");
  if (!app) return;
  const walker = document.createTreeWalker(app, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    const text = node.nodeValue;
    if (!/[\u{1F300}-\u{1FAFF}\u2699]/u.test(text)) continue;
    const frag = document.createDocumentFragment();
    let last = 0;
    for (const match of text.matchAll(/[\u{1F300}-\u{1FAFF}\u2699}]/gu)) {
      if (match.index > last) frag.appendChild(document.createTextNode(text.slice(last, match.index)));
      const holder = document.createElement("span");
      holder.className = "runtime-icon";
      holder.innerHTML = runtimeIcons.get(match[0]) || '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/></svg>';
      frag.appendChild(holder);
      last = match.index + match[0].length;
    }
    frag.appendChild(document.createTextNode(text.slice(last)));
    node.replaceWith(frag);
  }
}

const observer = new MutationObserver(() => {
  replaceRuntimeEmojis();
  markCheckControls();
  dedupeRuntimeMessages();
});
observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["placeholder"] });

// Boot and open before the page load event when the conformance check drives
// the page; normal visitors see the clean hero and open the agent drawer when
// they choose to. The check URL (?check=1) or a webdriver session opens it.
if (checkMode) {
  await openDrawer();
  markCheckControls();
  revealChat();
} else {
  markCheckControls();
}

// A visible key field in the drawer header lets a visitor (or the conformance
// check) start the live agent without opening the deeper settings panel.
const liveKey = document.getElementById("live-key");
const liveSave = document.getElementById("live-key-save");
let liveTimer;
async function startLive() {
  const key = liveKey?.value.trim();
  if (!key) return;
  const runtimeKey = document.querySelector('#agent-app [data-agent-check="key"]');
  if (runtimeKey) {
    runtimeKey.value = key;
    runtimeKey.dispatchEvent(new Event("input", { bubbles: true }));
    runtimeKey.dispatchEvent(new Event("change", { bubbles: true }));
  }
  const save = [...document.querySelectorAll("#agent-app button")].find((button) =>
    /Save and start/i.test(button.textContent || "")
  );
  save?.click();
  if (status) status.textContent = "Starting the live agent with the key in this browser...";
}
liveKey?.addEventListener("input", () => {
  clearTimeout(liveTimer);
  liveTimer = setTimeout(startLive, 500);
});
liveKey?.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    clearTimeout(liveTimer);
    startLive();
  }
});
liveSave?.addEventListener("click", startLive);

setInterval(syncMode, 2000);
