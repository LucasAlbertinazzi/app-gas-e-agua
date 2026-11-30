const icons = {
  brand: '<path d="M7 6V4h5v2M6 7h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Zm12 6c1-2 2-3 3-4 2 3 2 4 2 6a3 3 0 0 1-6 0"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18h2"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18m-9-9c5 5 5 13 0 18-5-5-5-13 0-18Z"/>',
  map: '<path d="M20 10c0 5-8 10-8 10S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  bag: '<path d="M5 8h14l2 12H3L5 8Zm3 1V7a4 4 0 0 1 8 0v2"/>',
  box: '<path d="m12 3 8 4v10l-8 4-8-4V7l8-4Zm-8 4 8 4 8-4m-8 4v10"/>',
  message: '<path d="M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-8l-6 3v-3a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"/><path d="M7 9h10m-10 4h7"/>',
  droplet: '<path d="M12 3c4 5 7 8 7 12a7 7 0 1 1-14 0c0-4 3-7 7-12Z"/>',
  truck: '<path d="M3 6h11v11H3ZM14 10h4l3 4v3h-7M7 17v1m11-1v1"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Zm3 5h6m-6 4h6"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
};

export function renderIcons() {
  for (const target of document.querySelectorAll("[data-icon]")) {
    const shape = icons[target.dataset.icon];
    if (shape) target.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" focusable="false">${shape}</svg>`;
  }
}
