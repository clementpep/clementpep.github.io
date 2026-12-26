import { formatDate, type RangeStats } from '../data/activity.ts';
/** The flat calendar the 3D map replaces: also the no-WebGL, no-JS final state. */
export function renderFlatCalendar(range: RangeStats): string {
  const pitch = 13;
  const cell = 10.5;
  const width = range.weeks * pitch;
  const height = 7 * pitch;
  const cells = range.days
    .map(
      (d) =>
        `<rect x="${d.week * pitch}" y="${d.weekday * pitch}" width="${cell}" height="${cell}" rx="2" class="lvl-${d.level}"><title>${d.count} contributions on ${formatDate(d.date)}</title></rect>`,
    )
    .join('');
  return `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Contribution calendar, ${range.label.replaceAll('&', '&amp;').replaceAll('\"', '&quot;').replaceAll('<', '&lt;')}">${cells}</svg>`;
}
