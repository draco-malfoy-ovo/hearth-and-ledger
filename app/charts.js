// charts.js — the site's three pictures, all hand-drawn SVG.
//
// No chart library is vendored: a spending donut is a ring of stroked
// circle segments, a goal ring is a single arc, and a meter is a div
// with a coloured fill. That keeps the first load tiny and every chart
// legible at screenshot size.

import { clamp, money } from './format.js';

// Spending by category as a donut. `slices` is [{ label, color, value }]
// and the total sits in the middle. Zero slices are skipped so the ring
// never shows a hairline gap for a category nobody touched.
export function donut(slices, size = 220, band = 30) {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  const radius = (size - band) / 2;
  const ring = 2 * Math.PI * radius;
  const mid = size / 2;
  let cursor = ring * 0.25; // begin at twelve o'clock
  const arcs = [];
  for (const slice of slices) {
    if (slice.value <= 0 || total <= 0) continue;
    const span = (slice.value / total) * ring;
    arcs.push(
      `<circle cx="${mid}" cy="${mid}" r="${radius}" fill="none" stroke="${slice.color}" ` +
      `stroke-width="${band}" stroke-dasharray="${Math.max(0, span - 2)} ${ring - span + 2}" ` +
      `stroke-dashoffset="${-cursor}"><title>${slice.label}: ${money(slice.value)}</title></circle>`,
    );
    cursor += span;
  }
  return (
    `<svg class="donut" viewBox="0 0 ${size} ${size}" role="img" ` +
    `aria-label="Spending by category, ${money(total)} in total">` +
    `<circle cx="${mid}" cy="${mid}" r="${radius}" fill="none" stroke="#eee5d8" stroke-width="${band}"></circle>` +
    arcs.join('') +
    `<text x="${mid}" y="${mid - 8}" text-anchor="middle" class="donut-total">${money(total)}</text>` +
    `<text x="${mid}" y="${mid + 16}" text-anchor="middle" class="donut-caption">spent so far</text>` +
    `</svg>`
  );
}

// One goal's progress as a ring with the percentage in the middle.
export function ring(fraction, color, size = 92, band = 9) {
  const part = clamp(fraction, 0, 1);
  const radius = (size - band) / 2;
  const ringLength = 2 * Math.PI * radius;
  const mid = size / 2;
  return (
    `<svg class="ring" viewBox="0 0 ${size} ${size}" role="img" aria-label="${Math.round(part * 100)}% saved">` +
    `<circle cx="${mid}" cy="${mid}" r="${radius}" fill="none" stroke="#eee5d8" stroke-width="${band}"></circle>` +
    `<circle cx="${mid}" cy="${mid}" r="${radius}" fill="none" stroke="${color}" stroke-width="${band}" ` +
    `stroke-linecap="round" stroke-dasharray="${part * ringLength} ${ringLength - part * ringLength}" ` +
    `transform="rotate(-90 ${mid} ${mid})"></circle>` +
    `<text x="${mid}" y="${mid + 5}" text-anchor="middle" class="ring-text">${Math.round(part * 100)}%</text>` +
    `</svg>`
  );
}

// A slim horizontal meter: coloured fill over a pale track. Budget bars
// and the 50/30/20 comparison are both built from this one piece.
export function meter(fraction, color) {
  const width = (clamp(fraction, 0, 1) * 100).toFixed(1);
  return `<span class="meter"><span class="meter-fill" style="width:${width}%;background:${color}"></span></span>`;
}
