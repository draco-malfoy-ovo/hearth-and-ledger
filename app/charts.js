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

// Cumulative spending curves for two months, day by day. `series` is
// [{ label, color, points: [[day, cumulative], ...] }] over a shared
// day axis; each line is labelled at its end with its month total, so
// the picture reads without a legend hunt. Gridlines every $1,000.
export function curveChart(series, width = 1040, height = 252) {
  const padL = 56, padR = 128, padT = 14, padB = 28;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const maxDay = Math.max(...series.map((s) => s.points[s.points.length - 1][0]));
  const maxVal = Math.max(...series.map((s) => s.points[s.points.length - 1][1]));
  const yTop = Math.max(1000, Math.ceil(maxVal / 1000) * 1000);
  const x = (day) => padL + (day / maxDay) * plotW;
  const y = (value) => padT + plotH - (value / yTop) * plotH;

  const grid = [];
  for (let v = 0; v <= yTop; v += 1000) {
    grid.push(
      `<line x1="${padL}" y1="${y(v)}" x2="${padL + plotW}" y2="${y(v)}" class="curve-grid"></line>` +
      `<text x="${padL - 8}" y="${y(v) + 4}" text-anchor="end" class="curve-axis">${money(v)}</text>`,
    );
  }
  for (const day of [1, 10, 20, maxDay]) {
    grid.push(`<text x="${x(day)}" y="${height - 8}" text-anchor="middle" class="curve-axis">${day}</text>`);
  }

  const lines = series.map((s) => {
    const pts = s.points.map(([day, value]) => `${x(day).toFixed(1)},${y(value).toFixed(1)}`).join(' ');
    const [lastDay, lastVal] = s.points[s.points.length - 1];
    return (
      `<polyline points="${pts}" fill="none" stroke="${s.color}" stroke-width="2.5" stroke-linejoin="round"></polyline>` +
      `<circle cx="${x(lastDay)}" cy="${y(lastVal)}" r="4" fill="${s.color}"></circle>` +
      `<text x="${x(lastDay) + 10}" y="${y(lastVal) + 4}" class="curve-end" fill="${s.color}">${s.label} ${money(lastVal)}</text>`
    );
  });

  return (
    `<svg class="curve" viewBox="0 0 ${width} ${height}" role="img" ` +
    `aria-label="Cumulative spending by day: ${series.map((s) => `${s.label} ${money(s.points[s.points.length - 1][1])}`).join(', ')}">` +
    grid.join('') + lines.join('') +
    `</svg>`
  );
}
