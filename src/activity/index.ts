import '../styles/activity-summary.css';

// One native slider spans all the months. This gives even the smallest
// chart a full-width touch target and a single keyboard stop.
function inspect(chart: HTMLElement, numbers: Intl.NumberFormat): void {
  const viewport = chart.querySelector<HTMLElement>('.monthly-bars')!;
  const months = viewport.querySelectorAll('li');
  const range = viewport.querySelector('input')!;
  const reading = viewport.querySelector<HTMLElement>('.month-reading')!;
  const peak = Math.max(
    1,
    ...Array.from(months, (m) => Number(m.dataset.amount)),
  );
  let selected: HTMLLIElement | undefined;

  function show(index: number) {
    const next = months[index];
    if (selected === next) return;
    selected?.removeAttribute('data-point');
    selected = next;
    if (next) {
      next.setAttribute('data-point', '');
      reading.textContent =
        next.dataset.month +
        ' · ' +
        numbers.format(Number(next.dataset.amount));
      viewport.style.setProperty(
        '--pos',
        ((index + 0.5) / months.length).toFixed(3),
      );
    }
    viewport.toggleAttribute('data-inspecting', !!next);
    // Horizontal position turns the glass. Light follows this period's scale.
    viewport.dispatchEvent(
      new CustomEvent('portfolio:month', {
        bubbles: true,
        detail: next
          ? {
              bearing: (index + 0.5) / months.length - 0.5,
              intensity: Number(next.dataset.amount) / peak,
            }
          : null,
      }),
    );
  }

  const describe = () =>
    range.setAttribute('aria-valuetext', months[range.valueAsNumber]!.title);
  describe();
  range.hidden = false;
  range.addEventListener('focus', () => show(range.valueAsNumber));
  range.addEventListener('blur', () => show(-1));
  range.addEventListener('input', () => {
    describe();
    show(range.valueAsNumber);
  });
  range.addEventListener('pointerdown', (e) => {
    // A native range can receive touch input without focus on mobile.
    if (e.pointerType === 'touch') show(range.valueAsNumber);
  });
  range.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || e.buttons) return;
    const index = Math.floor((e.offsetX / range.clientWidth) * months.length);
    show(Math.min(months.length - 1, Math.max(0, index)));
  });
  range.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'touch') return;
    show(document.activeElement === range ? range.valueAsNumber : -1);
  });
}

// The browser receives only monthly totals. No second WebGL context.
export function mountActivity(section: HTMLElement): void {
  const buttons = section.querySelectorAll<HTMLButtonElement>('[data-range]');
  const charts = section.querySelectorAll<HTMLElement>('.annual');
  const numbers = new Intl.NumberFormat(document.documentElement.lang || 'en');
  charts.forEach((chart) => inspect(chart, numbers));
  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      buttons.forEach((b) =>
        b.setAttribute('aria-pressed', String(b === button)),
      );
      const selected = button.getAttribute('aria-controls');
      section.dispatchEvent(
        new CustomEvent('portfolio:month', { bubbles: true }),
      );
      charts.forEach((chart) => {
        chart.hidden = chart.id !== selected;
      });
    });
  });
}
