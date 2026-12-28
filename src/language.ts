import type { Lang } from './data/briefs.ts';
import { destinations } from './data/navigation.ts';
import { mountActivity } from './activity/index.ts';

import { isLanguage, locales } from './data/locales.ts';
export function currentLanguage(): Lang {
  const code = document.documentElement.lang;
  return isLanguage(code) ? code : 'en';
}
export const say = (en: string, es: string, fr: string) =>
  ({ en, es, fr })[currentLanguage()];
const path = (lang: Lang) => locales[lang].path;

// Swap only the reader. The original WebGL context, physical state,
// keyboard focus and the selected project survive a language change.
export function installLanguages() {
  const local = !!document.querySelector('template[data-translation]');
  const prefetched = new Map<Lang, Promise<Document>>();
  const initial = currentLanguage();
  // Save the pristine static content before the scene takes ownership of it.
  const snapshot = document.implementation.createHTMLDocument();
  const tags = [
    '[name="description"]',
    '[property="og:description"]',
    '[property="og:title"]',
    '[property="og:url"]',
    '[rel="canonical"]',
    '[type="application/ld+json"]',
  ];
  snapshot.title = document.title;
  for (const el of document.head.querySelectorAll(tags.join(','))) {
    snapshot.head.append(el.cloneNode(true));
  }
  for (const node of document.querySelectorAll('#top,#main,.colophon'))
    snapshot.body.append(node.cloneNode(true));
  prefetched.set(initial, Promise.resolve(snapshot));
  function getPage(next: Lang) {
    if (!prefetched.has(next)) {
      const request = local
        ? Promise.resolve(
            document.querySelector<HTMLTemplateElement>(
              `template[data-translation="${next}"]`,
            )!.innerHTML,
          )
        : fetch(path(next)).then((r) => {
            if (!r.ok) throw Error('Language page unavailable');
            return r.text();
          });
      prefetched.set(
        next,
        request.then((text) => {
          const doc = new DOMParser().parseFromString(text, 'text/html');
          if (
            !doc.getElementById('certifications') ||
            (!local && doc.documentElement.lang !== next)
          )
            throw Error('Missing translation');
          return doc;
        }),
      );
    }
    return prefetched.get(next)!;
  }
  function updateLinks() {
    for (const a of document.querySelectorAll<HTMLAnchorElement>(
      'a[data-lang]',
    )) {
      a.href = path(a.dataset.lang as Lang) + location.hash;
      if (a.dataset.lang === currentLanguage())
        a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    }
    document
      .querySelector('.languages')!
      .setAttribute('aria-label', say('Language', 'Idioma', 'Langue'));
  }
  function apply(next: Lang, doc: Document) {
    const reader = document.getElementById('main')!;
    const route = reader.querySelector<HTMLInputElement>(
      '.priority-map input:checked',
    )?.id;
    const selected = reader.querySelector<HTMLElement>('.feature[data-active]');
    const anchor =
      selected ?? reader.querySelector<HTMLElement>('[data-reading]');
    const top = reader.scrollTop;
    const shift = anchor?.getBoundingClientRect().top ?? 0;
    const opened = new Set(
      Array.from(reader.querySelectorAll('.feature:has(details[open])'), (n) =>
        n.getAttribute('data-case'),
      ),
    );
    const range = document.querySelector<HTMLElement>(
      '[data-range][aria-pressed=true]',
    )?.dataset.range;
    document.documentElement.lang = next;
    for (const selector of [
      '#top > .shell',
      ...destinations
        .filter((d) => d.stone)
        .map((d) => '#' + d.id + ' > .shell'),
      '.colophon',
    ]) {
      const copy = doc.querySelector<HTMLElement>(selector)!;
      const element = document.importNode(copy, true);
      element
        .querySelectorAll('[data-reveal]')
        .forEach((n) => n.setAttribute('data-reveal', 'in'));
      element
        .querySelectorAll<HTMLButtonElement>('.enlarge')
        .forEach((n) => (n.hidden = false));
      document.querySelector(selector)!.replaceWith(element);
    }
    document
      .querySelectorAll<HTMLDetailsElement>('.feature details')
      .forEach((d) => {
        d.open = opened.has(d.closest('.feature')!.getAttribute('data-case'));
      });
    if (route) {
      const choice = document.getElementById(route) as HTMLInputElement | null;
      if (choice) choice.checked = true;
    }
    const mainTitle = locales[next].role;
    document.title =
      doc.title || 'Clément Peponnet — ' + mainTitle + ', Snetor';
    if (!document.documentElement.classList.contains('core-active')) {
      document.querySelector('.skip-link')!.textContent = say(
        'Skip to content',
        'Saltar al contenido',
        'Aller au contenu',
      );
    }
    document.querySelector('#menu')!.textContent = say('Menu', 'Menú', 'Menu');
    document
      .querySelector('#sections')!
      .setAttribute('aria-label', say('Sections', 'Secciones', 'Rubriques'));
    document
      .querySelectorAll<HTMLAnchorElement>('#sections a')
      .forEach((a, i) => (a.textContent = destinations[i]![next]));
    for (const meta of tags) {
      const n = doc.head.querySelector(meta);
      if (n)
        document.head
          .querySelector(meta)
          ?.replaceWith(document.importNode(n, true));
    }
    if (!local)
      history.replaceState(
        history.state,
        '',
        path(next) + location.search + location.hash,
      );
    updateLinks();
    const activity = document.querySelector<HTMLElement>('#activity')!;
    mountActivity(activity);
    if (range)
      activity
        .querySelector<HTMLButtonElement>('[data-range="' + range + '"]')
        ?.click();
    document.dispatchEvent(new Event('portfolio:language'));
    const restored =
      reader.querySelector<HTMLElement>('.feature[data-active]') ??
      reader.querySelector<HTMLElement>('[data-reading]');
    reader.scrollTop =
      top && restored
        ? reader.scrollTop + restored.getBoundingClientRect().top - shift
        : 0;
  }
  updateLinks();
  addEventListener('hashchange', updateLinks);
  document.addEventListener('portfolio:route', updateLinks);
  let generation = 0;
  document.addEventListener('click', async (e) => {
    const a = (e.target as Element).closest<HTMLElement>('[data-lang]');
    if (
      !a ||
      e.defaultPrevented ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      e.button !== 0
    )
      return;
    const next = a.dataset.lang;
    if (!isLanguage(next)) return;
    e.preventDefault();
    const token = ++generation;
    if (next === currentLanguage()) return;
    try {
      const doc = await getPage(next);
      if (token === generation) apply(next, doc);
    } catch {
      prefetched.delete(next);
      if (!local && token === generation)
        location.assign(path(next) + location.hash);
    }
  });
  // Each earlier history entry is still a valid static URL in its own language.
  addEventListener('popstate', () => {
    updateLinks();
    if (local) return;
    const segment = location.pathname.split('/')[1];
    const next = isLanguage(segment) ? segment : 'en';
    const token = ++generation;
    if (next !== currentLanguage()) {
      getPage(next)
        .then((doc) => {
          if (token === generation) apply(next, doc);
        })
        .catch(() => location.reload());
    }
  });
}
