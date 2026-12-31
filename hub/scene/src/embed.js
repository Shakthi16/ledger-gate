if (/[?&]embed=1\b/.test(location.search + location.hash)) {
  document.documentElement.classList.add('embed');
}
if (/[?&](dev|test=1)\b/.test(location.search)) {
  document.documentElement.classList.add('dev-test');
  window.addEventListener('DOMContentLoaded', () => {
    const stage = document.getElementById('stage');
    if (stage && !document.getElementById('harness')) {
      const d = document.createElement('details');
      d.id = 'harness';
      d.innerHTML = '<summary>Test events</summary><div class="body"></div><div class="body" id="stats">measuring…</div>';
      stage.appendChild(d);
    }
  });
}