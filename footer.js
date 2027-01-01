// Keeps the end of the footer's copyright range on the current year.
// Without JavaScript, the year written in index.html shows instead.
(() => {
  const year = document.getElementById("copyright-year");
  if (year) year.textContent = new Date().getFullYear();
})();
