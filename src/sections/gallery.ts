import { languages, locales } from '../data/locales.ts';
import { currentLanguage, say } from '../language';
import '../styles/view-languages.css';

// Keep each competition together. The second photograph belongs to the
// Microsoft team view, so moving to the next project always opens its diagram.
export function installGallery() {
  if (typeof HTMLDialogElement === 'undefined') return;
  const dialog = document.createElement('dialog');
  dialog.id = 'viewer';
  dialog.setAttribute('aria-labelledby', 'view-title');
  dialog.innerHTML = `<div class="view-wrap"><header>
    <div><p class="view-type"></p><h2 id="view-title"></h2></div>
    <div class="view-lang" role="group">
      ${languages
        .map((code) => {
          const short = code.toUpperCase();
          return `<button type="button" data-lang="${code}" lang="${code}" aria-label="${short} · ${locales[code].name}">${short}</button>`;
        })
        .join('')}
    </div>
    <button type="button" class="view-close" autofocus>×</button></header>
    <div class="viewport" tabindex="0" role="region"><img alt=""></div>
    <div class="view-tools"><button type="button" data-zoom aria-pressed="false"></button>
    <button type="button" data-photo hidden></button>
    <div class="view-pages"><button type="button" data-prev>←</button><span></span><button type="button" data-next>→</button></div></div>
    <p class="description" aria-live="polite"></p></div>`;
  document.body.append(dialog);
  const el = <T extends HTMLElement = HTMLElement>(s: string) =>
    dialog.querySelector<T>(s)!;
  const zone = el('.viewport'),
    image = el<HTMLImageElement>('img'),
    zoom = el('[data-zoom]'),
    photo = el('[data-photo]'),
    lang = el('.view-lang');
  let group: HTMLElement[] = [],
    index = 0,
    second = false;
  function magnify(on: boolean, keepPosition = false) {
    zoom.setAttribute('aria-pressed', String(on));
    zoom.textContent = on
      ? say('Fit image', 'Ajustar', 'Ajuster')
      : say('Zoom in', 'Ampliar', 'Agrandir');
    zone.classList.toggle('magnified', on);
    if (!keepPosition) zone.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }
  function show(n: number, other = false, translating = false) {
    index = (n + group.length) % group.length;
    const figure = group[index]!;
    const images = figure.querySelectorAll<HTMLImageElement>(':scope > img');
    second = other && images.length > 1;
    const src = images[second ? 1 : 0]!;
    image.src = src.src;
    image.alt = src.alt;
    el('.description').textContent = src.alt;
    el('.view-pages').hidden = group.length === 1;
    el('.view-pages span').textContent = `${index + 1} / ${group.length}`;
    el('#view-title').textContent = figure
      .closest('.feature')!
      .querySelector('h3')!.textContent;
    el('.view-type').textContent = figure.dataset.source!;
    photo.hidden = images.length === 1;
    photo.textContent = second
      ? say('Team', 'Equipo', 'Équipe')
      : say('Venue', 'Evento', 'Lieu');
    el('.view-close').setAttribute(
      'aria-label',
      say('Close visual', 'Cerrar imagen', 'Fermer l’image'),
    );
    el('[data-next]').setAttribute(
      'aria-label',
      say('Next visual', 'Imagen siguiente', 'Image suivante'),
    );
    el('[data-prev]').setAttribute(
      'aria-label',
      say('Previous visual', 'Imagen anterior', 'Image précédente'),
    );
    zone.setAttribute(
      'aria-label',
      say('Visual detail', 'Detalle de la imagen', 'Détail de l’image'),
    );
    lang.setAttribute('aria-label', say('Language', 'Idioma', 'Langue'));
    for (const button of lang.querySelectorAll('button')) {
      if (button.dataset.lang === currentLanguage())
        button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    }
    magnify(translating && zone.classList.contains('magnified'), translating);
  }
  function open(figure: HTMLElement) {
    group = figure.closest('.repos')
      ? Array.from(
          figure.closest('.repos')!.querySelectorAll<HTMLElement>('.evidence'),
        )
      : [figure];
    show(group.indexOf(figure));
    dialog.showModal();
  }
  photo.onclick = () => show(index, !second);
  el('.view-close').onclick = () => dialog.close();
  el('[data-prev]').onclick = () => show(index - 1);
  el('[data-next]').onclick = () => show(index + 1);
  zoom.onclick = () => magnify(!zone.classList.contains('magnified'));
  dialog.onkeydown = (e) => {
    if (
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      zone.classList.contains('magnified') ||
      group.length === 1
    )
      return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      show(index + (e.key === 'ArrowLeft' ? -1 : 1));
      e.preventDefault();
    }
  };
  dialog.onclick = (e) => {
    if (e.target === dialog) dialog.close();
  };
  let opener = '';
  dialog.onclose = () => {
    if (dialog.open) return;
    image.removeAttribute('src');
    group = [];
    if (
      opener &&
      document.querySelector('[data-reading] [data-case="' + opener + '"]')
    )
      document
        .querySelector<HTMLButtonElement>(
          '[data-case="' + opener + '"] .enlarge',
        )
        ?.focus({ preventScroll: true });
  };
  window.addEventListener('hashchange', () => dialog.close());
  window.addEventListener('popstate', () => dialog.close());
  document.addEventListener('portfolio:language', () => {
    if (!dialog.open) return;
    group = group.map((item) =>
      document.querySelector<HTMLElement>(
        '[data-case="' +
          item.closest<HTMLElement>('.feature')!.dataset.case +
          '"] .evidence',
      )!,
    );
    show(index, second, true);
  });
  document
    .querySelectorAll<HTMLButtonElement>('.enlarge')
    .forEach((b) => (b.hidden = false));
  document.addEventListener('click', (e) => {
    const button = (e.target as Element).closest<HTMLButtonElement>(
      'button.enlarge',
    );
    if (!button) return;
    opener = button.closest<HTMLElement>('.feature')!.dataset.case!;
    open(button.closest<HTMLElement>('.evidence')!);
  });
}
