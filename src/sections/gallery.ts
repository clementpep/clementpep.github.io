// A single native dialog keeps the reading position, selected stone and
// keyboard focus intact while a drawing or an app screen is examined.
export function installGallery() {
  if (typeof HTMLDialogElement === 'undefined') return;
  const dialog = document.createElement('dialog');
  dialog.id = 'viewer';
  dialog.setAttribute('aria-labelledby', 'view-title');
  dialog.innerHTML = `<div class="view-wrap">
    <header>
      <div><p class="view-type"></p><h2 id="view-title"></h2></div>
      <button type="button" class="view-close" aria-label="Close visual" autofocus>×</button>
    </header>
    <div class="viewport" tabindex="0" role="region" aria-label="Visual detail"><img alt=""></div>
    <div class="view-tools">
      <button type="button" data-zoom aria-pressed="false">Zoom in</button>
      <div class="view-pages"><button type="button" data-prev aria-label="Previous visual">←</button><span></span><button type="button" data-next aria-label="Next visual">→</button></div>
    </div>
    <p class="description" aria-live="polite"></p>
  </div>`;
  document.body.append(dialog);
  const el = <T extends HTMLElement = HTMLElement>(selector: string) =>
    dialog.querySelector<T>(selector)!;
  const zone = el('.viewport'),
    image = el<HTMLImageElement>('img'),
    zoom = el('button[data-zoom]');
  let images: HTMLImageElement[] = [];
  let index = 0;
  function magnify(on: boolean) {
    zoom.setAttribute('aria-pressed', String(on));
    zoom.textContent = on ? 'Fit image' : 'Zoom in';
    zone.classList.toggle('magnified', on);
    zone.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }
  function show(n: number) {
    index = (n + images.length) % images.length;
    const source = images[index]!;
    image.src = source.src;
    image.alt = source.alt;
    el('.description').textContent = source.alt;
    el('.view-pages').hidden = images.length === 1;
    el('.view-pages span').textContent = `${index + 1} / ${images.length}`;
    el('#view-title').textContent = source
      .closest('.feature')!
      .querySelector('h3')!.textContent;
    el('.view-type').textContent = source.closest('figure')!.dataset.source!;
    magnify(false);
  }
  el('.view-close').onclick = () => dialog.close();
  el('button[data-prev]').onclick = () => show(index - 1);
  el('button[data-next]').onclick = () => show(index + 1);
  zoom.onclick = () => magnify(!zone.classList.contains('magnified'));
  dialog.onkeydown = (e) => {
    if (
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      zone.classList.contains('magnified') ||
      images.length === 1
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
  dialog.onclose = () => {
    if (dialog.open) return;
    image.removeAttribute('src');
    images = [];
  };
  window.addEventListener('hashchange', () => dialog.close());
  for (const button of document.querySelectorAll<HTMLButtonElement>(
    '.enlarge',
  )) {
    button.hidden = false;
    button.onclick = () => {
      const figure = button.closest('figure')!;
      const group = figure.closest('.repos') ?? figure;
      images = Array.from(
        group.querySelectorAll<HTMLImageElement>('.evidence img'),
      );
      show(images.indexOf(figure.querySelector('img')!));
      dialog.showModal();
    };
  }
}
