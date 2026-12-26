if (/[?&]embed=1\b/.test(location.search + location.hash)) {
  document.documentElement.classList.add('embed');
}
if (/[?&]test=1\b/.test(location.search)) {
  document.documentElement.classList.add('dev-test');
}