import { destinations } from '../data/navigation.ts';
import { currentLanguage, say } from '../language.ts';
export const chapters = destinations;
export const parts = {
  'track-record': { selector: '.track', ids: [1, 2, 3, 4, 5] },
  work: { selector: '.card', ids: [1, 2, 3, 4, 5, 6, 7] },
  'side-projects': { selector: '.repo', ids: [1, 4, 6, 5] },
  infra: { selector: '.infra-case', ids: [1, 3, 7] },
};
export const number = (i: number) => String(i + 1).padStart(2, '0');
function svg(path: string) {
  return `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
}
const drag = svg(
  'M6 8 2 12l4 4M2 12h20m-4-4 4 4-4 4 M9 5Q12 4 15 5 M9 19Q12 20 15 19',
);
const z = svg(
  'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Zm-6.5-3v6m-3-3h6m2 5 5.5 5.5',
);
const select = svg('M7 3 19 14l-6 .1L10 20 7 3Z M4 8H2 M5 5 3 3 M11 3l1-2');
export function build(stage: HTMLElement) {
  stage.setAttribute('role', 'region');
  document.querySelector('.topbar')!.setAttribute('role', 'banner');
  stage.insertAdjacentHTML(
    'beforeend',
    `<button id="seed" aria-describedby="instruction"></button>
    <div id="atlas" role="group">${chapters.map((c, i) => `<button ${c.stone ? `data-chapter="${c.id}"` : 'id="portrait"'} aria-controls="${c.stone ? c.id : 'top'}" class="facet"><span>${c.stone ? `<small>${number(i)}</small>` : ''}<b></b></span></button>`).join('')}</div>
    <div id="stones" role="group"></div><button id="return-core"></button>
    <div class="opening"><h1>Clément <i>Peponnet</i></h1>
      <p class="opening-role"><span></span><i aria-hidden="true">·</i><span lang="en">Forward Deployed Engineer</span></p>
      <div class="choices">
        <button id="invitation"><span></span></button>
        <div><button data-projects aria-haspopup="dialog"></button><button id="direct-contact"></button></div>
      </div>
    </div><div id="lift-hint" aria-hidden="true"></div><div id="entry-name" aria-hidden="true"></div>`,
  );
  document.getElementById('motion')!.insertAdjacentHTML(
    'beforebegin',
    `<span class="byline core-ui"></span><button id="guide" class="core-ui" aria-haspopup="dialog">?</button>
      <button type="button" class="core-ui" id="audio-toggle" aria-pressed="false">
        <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round">
          <g><path d="M4 10v4"/><path d="M8 6v12"/><path d="M12 3.5v17"/><path d="M16 7v10"/><path d="M20 9v6"/></g>
          <path d="M4 20 20 4"/>
        </svg>
      </button>`,
  );
  stage.insertAdjacentHTML(
    'afterend',
    `<a class="core-ui" id="reading-mode" href="?view=read">${svg('M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14')}<span></span></a>
    <div class="core-ui" id="chapter-tools">
      <button data-projects aria-haspopup="dialog"><span></span>${svg('m6 9 6 6 6-6')}</button>
      <button id="share-case">${svg('M9 15l6-6m-5-3 2-2a5.7 5.7 0 0 1 8 8l-2 2M6 10l-2 2a5.7 5.7 0 0 0 8 8l2-2')}</button>
      <span class="copy-feedback" role="status"></span>
    </div>
    <button class="core-ui" id="back">${svg('M9 5 2 12 9 19 M2 12H22')}<span></span></button>
    <div class="core-ui" id="instrument" role="region">
    <div id="instruction"><span>${drag}<span></span></span><span>${z}<span></span></span><span>${select}<span></span></span></div>
    <div class="lens">
      <button id="far">${svg('M5 12h14')}</button>
      <button id="origin">100%</button>
      <button id="near">${svg('M5 12h14M12 5v14')}</button>
    </div></div>
    <dialog id="how" aria-labelledby="how-title">
      <form method="dialog"><button>${svg('M5 5L19 19M19 5L5 19')}</button></form>
      <h2 id="how-title"></h2><p></p><p></p><p></p>
    </dialog>`,
  );
  function translate() {
    const text = (s: string, en: string, es: string, fr: string) =>
      (document.querySelector(s)!.textContent = say(en, es, fr));
    const label = (s: string, en: string, es: string, fr: string) =>
      document.querySelector(s)!.setAttribute('aria-label', say(en, es, fr));
    text(
      '#invitation span',
      'Explore in 3D',
      'Explorar en 3D',
      'Explorer en 3D',
    );
    text(
      '.choices [data-projects]',
      'View projects',
      'Ver proyectos',
      'Voir les projets',
    );
    text('#direct-contact', 'Contact me', 'Contactar', 'Me contacter');
    text('#chapter-tools button span', 'Projects', 'Proyectos', 'Projets');
    text(
      '#reading-mode span',
      'Reading mode',
      'Modo lectura',
      'Lecture simple',
    );
    label('#share-case', 'Copy link', 'Copiar enlace', 'Copier le lien');
    document.getElementById('share-case')!.title = say(
      'Copy link',
      'Copiar enlace',
      'Copier le lien',
    );
    label(
      '#stage',
      'Interactive sculpture',
      'Escultura interactiva',
      'Sculpture interactive',
    );
    label(
      '#seed',
      'Open the core to discover the portfolio',
      'Abre el núcleo para explorar el portafolio',
      'Ouvrir le cœur pour explorer le portfolio',
    );
    label(
      '#atlas',
      'Choose a facet',
      'Elige una faceta',
      'Choisir une facette',
    );
    label(
      '#stones',
      'Select an entry',
      'Selecciona un proyecto',
      'Choisir un projet',
    );
    label(
      '#return-core',
      'Return to the six facets',
      'Volver a las seis facetas',
      'Revenir aux six facettes',
    );
    label(
      '#guide',
      'How to explore',
      'Cómo explorar',
      'Comment explorer la sculpture',
    );
    label(
      '#audio-toggle',
      'Music and sound effects',
      'Música y efectos de sonido',
      'Musique et effets sonores',
    );
    label(
      '#instrument',
      'View controls',
      'Controles de vista',
      'Commandes de la vue',
    );
    label('#far', 'Zoom out', 'Alejar', 'Zoom arrière');
    label('#near', 'Zoom in', 'Acercar', 'Zoom avant');
    label('#how button', 'Close guide', 'Cerrar guía', 'Fermer le guide');
    const origin = document.getElementById('origin')!;
    origin.title = say(
      'Reset view',
      'Restablecer vista',
      'Réinitialiser la vue',
    );
    origin.setAttribute(
      'aria-label',
      origin.textContent +
        say(
          ', reset rotation and zoom',
          ', restablecer giro y zoom',
          ', réinitialiser la rotation et le zoom',
        ),
    );
    text(
      '.opening-role span',
      'Head of AI at Snetor',
      'Director de IA en Snetor',
      'Directeur IA chez Snetor',
    );
    text(
      '.byline',
      'Head of AI — Snetor',
      'Director de IA — Snetor',
      'Directeur IA — Snetor',
    );
    text(
      '#how-title',
      'Explore the core',
      'Explora el núcleo',
      'Explorer le cœur',
    );
    text(
      '#how p:first-of-type',
      'Move over the strands. Click or tap the crystal to open it. For a slower reveal, hold and lift. Choose a stone or open my profile in the centre.',
      'Pasa el cursor por los hilos. Pulsa el cristal para abrirlo o mantén pulsado y desliza hacia arriba. Elige una piedra o abre mi perfil en el centro.',
      'Survolez les fils. Touchez le cristal ou cliquez dessus pour l’ouvrir. Pour le déployer à votre rythme, maintenez l’appui et glissez vers le haut. Choisissez une pierre ou ouvrez mon profil au centre.',
    );
    text(
      '#how p:nth-of-type(2)',
      'Drag to rotate. Pinch or scroll to zoom. Select the percentage to reset. Numbered stones open projects.',
      'Arrastra para girar. Pellizca o usa la rueda para acercar la vista. Pulsa el porcentaje para restablecerla. Las piedras numeradas abren los proyectos.',
      'Faites glisser la sculpture pour la tourner. Zoomez avec deux doigts ou la molette. Touchez le pourcentage pour réinitialiser la vue. Les pierres numérotées ouvrent les projets.',
    );
    text(
      '#how p:last-child',
      'Use Tab to select a stone, Enter to open it and Escape to go back. Arrow keys rotate, + and − zoom, and Home resets the view.',
      'Usa Tab para seleccionar, Intro para abrir y Esc para volver. Gira con las flechas, ajusta el zoom con + y − y pulsa Inicio para restablecer la vista.',
      'Au clavier, sélectionnez une pierre avec Tab, ouvrez-la avec Entrée et revenez avec Échap. Les flèches font tourner la sculpture. Utilisez + et − pour zoomer et la touche Début pour réinitialiser la vue.',
    );
    text(
      '#instruction > span:first-child span',
      'Drag to turn',
      'Arrastra para girar',
      'Glissez pour tourner',
    );
    const pinch = matchMedia('(pointer:coarse)').matches;
    text(
      '#instruction > span:nth-child(2) span',
      pinch ? 'Pinch to zoom' : 'Scroll to zoom',
      pinch ? 'Pellizca para ampliar' : 'Zoom con la rueda',
      pinch ? 'Pincez pour zoomer' : 'Zoom à la molette',
    );
    document
      .querySelectorAll('#atlas .facet b')
      .forEach((el, i) => (el.textContent = chapters[i]![currentLanguage()]));
  }
  translate();
  document.addEventListener('portfolio:language', translate);
}
