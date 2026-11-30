import { metrics } from '../data/content.ts';

/**
 * Three small figures, hand-built as inline SVG.
 *
 * Encoding decisions, in the order the data-viz method asks for them:
 *  - Stage volumes are an *ordered* series, so they get the validated
 *    sequential ramp rather than four categorical hues.
 *  - The use-case portfolio is a count per quadrant. There is no ordering
 *    between quadrants, so a value ramp would be a double encoding — one hue,
 *    area-proportional circles, count printed.
 *  - Total cost is one measure with one emphasised member and one genuine
 *    range. Emphasis is accent-versus-neutral, not two competing hues.
 *
 * Every SVG is aria-hidden and paired with a visually-hidden table, so the
 * figures are readable by screen reader and by anyone who prints the page.
 */

const fmt = new Intl.NumberFormat('en-GB');

function barPath(x: number, y: number, w: number, h: number, r = 4): string {
  const radius = Math.min(r, w);
  return [
    `M${x},${y}`,
    `H${x + w - radius}`,
    `a${radius},${radius} 0 0 1 ${radius},${radius}`,
    `V${y + h - radius}`,
    `a${radius},${radius} 0 0 1 ${-radius},${radius}`,
    `H${x}`,
    'Z',
  ].join(' ');
}

// The wrapper carries the hiding: a table ignores width: 1px and sizes to its
// content, which pushed the page 64 px wider than a phone screen.
function table(caption: string, headers: string[], rows: string[][]): string {
  return `<div class="visually-hidden"><table><caption>${caption}</caption><thead><tr>${headers
    .map((h) => `<th scope="col">${h}</th>`)
    .join('')}</tr></thead><tbody>${rows
    .map((r) => `<tr>${r.map((c, i) => (i === 0 ? `<th scope="row">${c}</th>` : `<td>${c}</td>`)).join('')}</tr>`)
    .join('')}</tbody></table></div>`;
}

/* ------------------------------------------------------- stage volumes -- */

function funnelSvg(): string {
  const { steps } = metrics.funnel;
  const ramp = ['var(--ramp-4)', 'var(--ramp-3)', 'var(--ramp-2)', 'var(--ramp-1)'];
  const W = 660;
  const rowH = 62;
  const barH = 16;
  const labelW = 236;
  const valueW = 84;
  const trackW = W - labelW - valueW;
  const max = Math.max(...steps.map((s) => s.value));
  const H = steps.length * rowH;

  const rows = steps
    .map((step, i) => {
      const y = i * rowH + (rowH - barH) / 2 - 8;
      const w = Math.max((step.value / max) * trackW, 3);
      return `
        <text x="0" y="${y + barH / 2}" class="c-label" dominant-baseline="middle">${step.label}</text>
        <path d="${barPath(labelW, y, w, barH)}" fill="${ramp[i] ?? ramp[0]}" />
        <text x="${labelW + w + 12}" y="${y + barH / 2}" class="c-value" dominant-baseline="middle">${fmt.format(
          step.value,
        )}</text>
        <text x="${labelW}" y="${y + barH + 17}" class="c-sub">${
          i === 0 ? 'baseline' : `${Math.round((step.value / (steps[i - 1]?.value ?? 1)) * 100)}% of previous stage`
        }</text>`;
    })
    .join('');

  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false">
    <line x1="${labelW}" y1="0" x2="${labelW}" y2="${H - 14}" class="c-axis" />
    ${rows}
  </svg>`;
}

/* -------------------------------------------------- use-case portfolio -- */

function matrixSvg(): string {
  const { groups, axes } = metrics.matrix;
  const W = 660;
  const H = 470;
  const pad = { top: 18, right: 16, bottom: 52, left: 44 };
  const plotW = W - pad.left - pad.right;
  const plotH = H - pad.top - pad.bottom;
  const cx = pad.left + plotW / 2;
  const cy = pad.top + plotH / 2;

  // top-left, top-right, bottom-left, bottom-right — matching the order the
  // groups are declared in, which is how the portfolio was actually sorted.
  const anchors = [
    { x: pad.left + plotW * 0.26, y: pad.top + plotH * 0.27 },
    { x: pad.left + plotW * 0.74, y: pad.top + plotH * 0.27 },
    { x: pad.left + plotW * 0.26, y: pad.top + plotH * 0.74 },
    { x: pad.left + plotW * 0.74, y: pad.top + plotH * 0.74 },
  ];

  const maxCount = Math.max(...groups.map((g) => g.count));
  const maxR = 46;

  const marks = groups
    .map((group, i) => {
      const a = anchors[i];
      if (!a) return '';
      const r = Math.max(Math.sqrt(group.count / maxCount) * maxR, 9);
      return `
        <circle cx="${a.x}" cy="${a.y}" r="${r}" fill="var(--brass)" fill-opacity="0.2"
                stroke="var(--brass)" stroke-width="1.5" />
        <text x="${a.x}" y="${a.y}" class="c-quadrant-value" text-anchor="middle" dominant-baseline="central">${group.count}</text>
        <text x="${a.x}" y="${a.y + r + 20}" class="c-label" text-anchor="middle">${group.name}</text>`;
    })
    .join('');

  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false">
    <rect x="${pad.left}" y="${pad.top}" width="${plotW}" height="${plotH}" class="c-plot-bg" />
    <line x1="${cx}" y1="${pad.top}" x2="${cx}" y2="${pad.top + plotH}" class="c-axis" />
    <line x1="${pad.left}" y1="${cy}" x2="${pad.left + plotW}" y2="${cy}" class="c-axis" />
    ${marks}
    <text x="${cx}" y="${H - 18}" class="c-sub" text-anchor="middle">low ← ${axes.x} → high</text>
    <text x="${pad.left - 16}" y="${cy}" class="c-sub" text-anchor="middle"
          transform="rotate(-90 ${pad.left - 16} ${cy})">low ← ${axes.y} → high</text>
  </svg>`;
}

/* --------------------------------------------------------- cost of ownership */

function tcoSvg(): string {
  const [own, low, high] = metrics.tco.series;
  if (!own || !low || !high) return '';

  const W = 660;
  const H = 210;
  const labelW = 236;
  const trackW = W - labelW - 78;
  const scale = (v: number) => (v / 1000) * trackW;
  const barH = 18;

  const rowY = [46, 126];
  const ownW = scale(own.value);
  const bandX = labelW + scale(low.value);
  const bandW = scale(high.value - low.value);

  const ticks = [0, 250, 500, 750, 1000]
    .map(
      (t) => `
      <line x1="${labelW + scale(t)}" y1="26" x2="${labelW + scale(t)}" y2="${H - 34}" class="c-grid" />
      <text x="${labelW + scale(t)}" y="${H - 16}" class="c-sub" text-anchor="middle">${t}</text>`,
    )
    .join('');

  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false">
    ${ticks}
    <text x="0" y="${rowY[0]! + barH / 2}" class="c-label" dominant-baseline="middle">${own.name}</text>
    <path d="${barPath(labelW, rowY[0]!, ownW, barH)}" fill="var(--brass)" />
    <text x="${labelW + ownW + 12}" y="${rowY[0]! + barH / 2}" class="c-value" dominant-baseline="middle">${own.value}</text>

    <text x="0" y="${rowY[1]! + barH / 2}" class="c-label" dominant-baseline="middle">Commercial SaaS, quoted range</text>
    <rect x="${bandX}" y="${rowY[1]!}" width="${bandW}" height="${barH}" rx="4" fill="var(--bone-dim)" fill-opacity="0.32" />
    <line x1="${bandX}" y1="${rowY[1]! - 5}" x2="${bandX}" y2="${rowY[1]! + barH + 5}" class="c-cap" />
    <line x1="${bandX + bandW}" y1="${rowY[1]! - 5}" x2="${bandX + bandW}" y2="${rowY[1]! + barH + 5}" class="c-cap" />
    <text x="${bandX - 10}" y="${rowY[1]! + barH / 2}" class="c-value" text-anchor="end" dominant-baseline="middle">${low.value}</text>
    <text x="${bandX + bandW + 12}" y="${rowY[1]! + barH / 2}" class="c-value" dominant-baseline="middle">${high.value}</text>

    <text x="${labelW}" y="18" class="c-sub">Indexed — self-hosted option = 100</text>
  </svg>`;
}

/* ------------------------------------------------------------------ export */

export function renderFigures(): string {
  const { funnel, matrix, tco } = metrics;

  const funnelTable = table(
    funnel.title,
    ['Stage', 'Count'],
    funnel.steps.map((s) => [s.label, fmt.format(s.value)]),
  );
  const matrixTable = table(
    matrix.title,
    ['Category', 'Use cases'],
    matrix.groups.map((g) => [g.name, String(g.count)]),
  );
  const tcoTable = table(
    tco.title,
    ['Option', 'Indexed three-year cost'],
    tco.series.map((s) => [s.name, String(s.value)]),
  );

  return `
    <div class="figures">
      <figure class="figure">
        <figcaption>
          <h3 class="figure__title">${funnel.title}</h3>
          <p class="figure__caption">${funnel.caption}</p>
        </figcaption>
        <div class="figure__plot">${funnelSvg()}</div>
        ${funnelTable}
      </figure>

      <figure class="figure">
        <figcaption>
          <h3 class="figure__title">${matrix.title}</h3>
          <p class="figure__caption">${matrix.caption}</p>
        </figcaption>
        <div class="figure__plot">${matrixSvg()}</div>
        ${matrixTable}
      </figure>

      <figure class="figure">
        <figcaption>
          <h3 class="figure__title">${tco.title}</h3>
          <p class="figure__caption">${tco.caption}</p>
        </figcaption>
        <div class="figure__plot">${tcoSvg()}</div>
        ${tcoTable}
      </figure>
    </div>`;
}
