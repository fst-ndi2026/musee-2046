/* Line icons for the exhibited objects (48 × 48, stroke = currentColor). Decorative: the cartels carry the text. */
const dot = (x, y, r = 1.6) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" stroke="none"/>`;
const I = {
  // salle 1
  film: '<rect x="6" y="10" width="36" height="28" rx="2"/><path d="M6 16h36M6 32h36M12 10v6M20 10v6M28 10v6M36 10v6M12 32v6M20 32v6M28 32v6M36 32v6"/><path d="M21 20.5l7 3.5-7 3.5z"/>',
  trombone: '<path d="M30 34V14a6 6 0 0 0-12 0v22a9 9 0 0 0 18 0V18" /><path d="M8 40L40 8" stroke-dasharray="2 3"/>',
  pluton: '<circle cx="24" cy="24" r="7"/><ellipse cx="24" cy="24" rx="20" ry="7" stroke-dasharray="2 4" transform="rotate(-17 24 24)"/>' + dot(24, 24, 2),
  iphone: '<rect x="13" y="4" width="22" height="40" rx="5"/><path d="M21 8h6"/><circle cx="24" cy="25" r="5" stroke-dasharray="2 2.5"/>' + dot(24, 25),
  bitcoin: '<path d="M12 4h17l8 8v32H12z"/><path d="M29 4v8h8"/><rect x="17" y="21" width="8" height="5" rx="2.5"/><rect x="23" y="29" width="8" height="5" rx="2.5"/><path d="M17 16h12M17 39h14"/>',
  higgs: '<circle cx="24" cy="24" r="17"/><path d="M7 24h12M29 24h12M24 7v12M24 29v12" stroke-dasharray="2 2.5"/><path d="M14 14l5 5M34 34l-5-5M34 14l-5 5M14 34l5-5"/>' + dot(24, 24, 3.2),
  // salle 2
  briques: '<rect x="6" y="8" width="11" height="6" rx="1"/><rect x="19" y="8" width="11" height="6" rx="1"/><rect x="32" y="8" width="11" height="6" rx="1"/><rect x="6" y="17" width="11" height="6" rx="1"/><rect x="32" y="17" width="11" height="6" rx="1"/><path d="M15 40h18"/>' + dot(26, 31, 2.4),
  ondes: '<circle cx="20" cy="24" r="3"/><circle cx="28" cy="24" r="3"/><path d="M12 14a14 14 0 0 0 0 20M36 14a14 14 0 0 1 0 20M6 9a21 21 0 0 0 0 30M42 9a21 21 0 0 1 0 30"/>',
  paris: '<circle cx="24" cy="24" r="16"/><path d="M8 24h32M24 8c-6 5-6 27 0 32M24 8c6 5 6 27 0 32"/><path d="M15 36l18-24" stroke-dasharray="2 3"/>',
  fusee: '<path d="M24 4c4 4 6 10 6 17v14H18V21c0-7 2-13 6-17z"/><path d="M18 28l-5 5v6l5-3M30 28l5 5v6l-5-3"/><path d="M8 44h32"/><path d="M22 38v3M26 38v3" stroke-dasharray="1.5 2"/>',
  trounoir: '<ellipse cx="24" cy="24" rx="19" ry="7" stroke-dasharray="2 3"/><circle cx="24" cy="24" r="9"/><circle cx="24" cy="24" r="5" fill="currentColor" stroke="none" opacity=".9"/><path d="M12 16a14 14 0 0 1 24 0"/>',
  // salle 3
  arn: '<path d="M14 6c12 6 8 12 20 18s8 12 -2 18"/><path d="M34 6c-12 6-8 12-20 18s-8 12 2 18" opacity=".55"/><path d="M18 11h12M20 18h8M20 30h8M18 37h12" stroke-dasharray="2 2"/>',
  proteine: '<path d="M8 36c4-10 12 2 16-8s-6-12 2-18 14 6 10 14-12 2-14 10 8 10 14 4"/>' + dot(8, 36, 2.2) + dot(36, 38, 2.2),
  webb: '<path d="M24 8l7 4v8l-7 4-7-4v-8z"/><path d="M31 20l7 4v8l-7 4-7-4M17 20l-7 4v8l7 4 7-4M24 24v8"/><path d="M24 40v4"/>',
  fusion: '<circle cx="24" cy="24" r="6"/><path d="M24 4v8M24 36v8M4 24h8M36 24h8M10 10l6 6M38 38l-6-6M38 10l-6 6M10 38l6-6"/>' + dot(24, 24, 2),
  nuit: '<path d="M30 6a12 12 0 1 0 12 16A10 10 0 0 1 30 6z"/><rect x="6" y="28" width="24" height="14" rx="2"/><path d="M13 33l-3 2.5 3 2.5M23 33l3 2.5-3 2.5M19 32l-2 7"/>',
  // salle 4
  langues: '<path d="M6 10h20a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H15l-6 5v-5H6a3 3 0 0 1-3-3v-9a3 3 0 0 1 3-3z"/><path d="M42 22H24a3 3 0 0 0-3 3v8a3 3 0 0 0 3 3h10l5 4v-4h3a3 3 0 0 0 3-3v-8a3 3 0 0 0-3-3z" stroke-dasharray="3 2"/><path d="M10 16h12M10 20h7"/>',
  beton: '<path d="M6 42h36M8 42V30h14v12M22 42V22h18v20"/><path d="M12 34h6M26 28h10M26 34h10"/><path d="M30 16c0-6 6-10 10-10 0 6-4 10-10 10zM30 16l5-5"/>',
  grippe: '<path d="M24 5l15 6v11c0 10-7 17-15 21C16 39 9 32 9 22V11z"/><path d="M17 24l5 5 9-10"/>',
  mine: '<rect x="12" y="10" width="20" height="32" rx="3"/><path d="M18 6h8v4"/><path d="M36 18a10 10 0 0 1 2 14M38 32l-4 1M38 32l1-4"/><path d="M17 30l4-8h4l-3 6h5l-6 9"/>',
  // salle 5
  lune: '<path d="M6 40a18 18 0 0 1 36 0"/><path d="M14 40v-6a10 10 0 0 1 20 0v6"/><path d="M20 34h8M24 24v-8M21 16h6"/><path d="M4 40h40"/>',
  muraille: '<path d="M4 40h40"/><path d="M10 40V30M10 30a4 4 0 1 1 0-8 4 4 0 1 1 0 8zM22 40V26M22 26a5 5 0 1 1 0-10 5 5 0 1 1 0 10zM36 40V30M36 30a4 4 0 1 1 0-8 4 4 0 1 1 0 8z"/><path d="M2 44h44" stroke-dasharray="2 3"/>',
  centrale: '<circle cx="18" cy="20" r="8"/><path d="M18 8v-3M18 35v-3M6 20H3M33 20h-3"/><path d="M26 28l6 6h10v8H30"/><path d="M42 36h4M42 40h4"/>',
  flou: '<circle cx="24" cy="24" r="16" stroke-dasharray="1.5 4"/><circle cx="24" cy="24" r="9" stroke-dasharray="1 5" opacity=".6"/>'
};
export function paintIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => {
    el.insertAdjacentHTML('afterbegin', `<svg class="ico" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${I[el.dataset.icon] || ''}</svg>`);
  });
}
