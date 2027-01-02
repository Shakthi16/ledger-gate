if (/[?&]embed=1\b/.test(location.search + location.hash)) {
  document.documentElement.classList.add('embed');
}