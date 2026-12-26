// Boot the reference browser runtime against this origin's published network.
const base = new URL("./", import.meta.url).href;
const status = document.querySelector("#assistant-status");
try {
  const { boot } = await import("./runtime/index.js");
  const booted = await boot("#agent-app", {
    originUrl: base,
    sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", base).href,
  });
  window.__nsweb = { engine: booted.engine };
  status.textContent = "Assistant connected to this origin.";
} catch (error) {
  status.textContent = "The assistant could not load. You can still use this origin's published network directly.";
  console.error("Assistant startup failed", error);
}
