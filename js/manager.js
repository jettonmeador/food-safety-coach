// Kitchen manager guide: the Print button (kept out of the page for the CSP).
document.addEventListener('click', e => {
  if (e.target.closest('[data-print]')) window.print();
});
