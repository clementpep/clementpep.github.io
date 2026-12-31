import { currentLanguage, say } from './language.ts';
import { destinations } from './data/navigation.ts';

export const readingMode = () =>
  new URLSearchParams(location.search).get('view') === 'read';

export function installPaths() {
  const dialog = document.createElement('dialog');
  dialog.id = 'project-index';
  dialog.setAttribute('aria-labelledby', 'index-title');
  document.body.append(dialog);

  // The text and the links come from the localized reader itself. No separate
  // index to maintain, and no duplication of the projects in the printed CV.
  function showProjects() {
    const active = document.querySelector<HTMLElement>('.feature[data-active]');
    dialog.innerHTML = `<form method="dialog"><button aria-label="${say('Close', 'Cerrar', 'Fermer')}" autofocus>×</button></form>
      <h2 id="index-title">${say('Projects', 'Proyectos', 'Projets')}</h2>`;
    if (!active)
      dialog.append(document.querySelector('.featured')!.cloneNode(true));
    for (const chapter of destinations) {
      const entries = document
        .getElementById(chapter.id)
        ?.querySelectorAll<HTMLElement>('.feature[data-case]');
      if (!entries?.length) continue;
      const group = document.createElement('details');
      const heading = document.createElement('summary');
      heading.textContent = chapter[currentLanguage()];
      group.append(heading);
      for (const [i, row] of entries.entries()) {
        const link = document.createElement('a');
        link.href = '#' + row.id;
        link.textContent = row.querySelector('h3')!.textContent;
        const number = document.createElement('small');
        number.textContent = String(i + 1).padStart(2, '0');
        link.prepend(number);
        if (row === active) {
          link.setAttribute('aria-current', 'location');
          group.open = true;
        }
        group.append(link);
      }
      dialog.append(group);
    }
    const nav = document.createElement('div');
    nav.className = 'index-footer';
    const core = document.documentElement.classList.contains('core-active');
    nav.innerHTML = `<a href="${core ? '#profile' : '#top'}">${say('Contact', 'Contacto', 'Contact')}</a>
      <button data-print>${say('Print CV', 'Imprimir CV', 'Imprimer le CV')}</button>
      <a data-switch-view>${
        core
          ? say('Reading mode', 'Modo lectura', 'Lecture simple')
          : say('Explore in 3D', 'Explorar en 3D', 'Explorer en 3D')
      }</a>`;
    const mode = nav.querySelector<HTMLAnchorElement>('[data-switch-view]')!;
    mode.href = (core ? '?view=read' : '?view=3d') + location.hash;
    dialog.append(nav);
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  dialog.addEventListener('click', (e) => {
    if ((e.target as Element).closest('a, [data-print]')) dialog.close();
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        dialog.close();
    }
  });
  window.addEventListener('popstate', () => dialog.close());
  let feedbackTimer = 0;
  async function copyLink() {
    const url = new URL(location.href);
    const selected = document.querySelector('.feature[data-active]');
    if (selected) url.hash = selected.id;
    const feedback = document.querySelector<HTMLElement>('.copy-feedback')!;
    try {
      await navigator.clipboard.writeText(url.href);
      feedback.textContent = say('Link copied', 'Enlace copiado', 'Lien copié');
      clearTimeout(feedbackTimer);
      feedbackTimer = window.setTimeout(
        () => (feedback.textContent = ''),
        2000,
      );
    } catch {
      window.prompt(
        say('Copy link', 'Copiar enlace', 'Copier le lien'),
        url.href,
      );
    }
  }
  document.addEventListener('click', (e) => {
    const target = e.target as Element;
    if (target.closest('[data-projects]')) showProjects();
    if (target.closest('[data-print]')) window.print();
    if (target.closest('#share-case')) void copyLink();
  });
}
