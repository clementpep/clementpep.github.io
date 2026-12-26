import '../styles/activity-summary.css';

// The browser receives only the completed, anonymous charts in the HTML.
// Keep the default chart readable without JavaScript or a second WebGL context.
export function mountActivity(section: HTMLElement): void {
  const buttons = section.querySelectorAll<HTMLButtonElement>('[data-range]');
  const charts = section.querySelectorAll<HTMLElement>('.annual');
  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      buttons.forEach((b) =>
        b.setAttribute('aria-pressed', String(b === button)),
      );
      const selected = button.getAttribute('aria-controls');
      charts.forEach((chart) => {
        chart.hidden = chart.id !== selected;
      });
    });
  });
}
