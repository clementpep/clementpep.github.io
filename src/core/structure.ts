import { meta } from '../data/content';
import {
  deliveries as timeline,
  platform as work,
  hackathon,
} from '../data/briefs';
export const chapters = [
  { id: 'track-record', name: 'Timeline', p: 0.18 },
  { id: 'work', name: 'Work', p: 0.38 },
  { id: 'approach', name: 'Approach', p: 0.5 },
  { id: 'side-projects', name: 'Hackathon', p: 0.62 },
  { id: 'activity', name: 'Activity', p: 0.82 },
  { id: 'notes', name: 'Notes', p: 0.9 },
  { id: 'contact', name: 'Contact', p: 1 },
  { id: 'profile', name: 'Profile', p: 0 },
];

export const parts = {
  'track-record': {
    selector: '.track',
    ids: [1, 2, 3, 4, 5],
    labels: timeline.map((e) => e.title),
  },
  work: {
    selector: '.card',
    ids: [1, 2, 3, 4, 5, 6, 7],
    labels: work.map((e) => e.title),
  },
  'side-projects': {
    selector: '.repo',
    ids: [1, 4, 6],
    labels: hackathon.map((e) => e.title),
  },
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
const rose = svg(
  'M12 1C13 9 15 11 22 12 15 13 13 15 12 23 11 15 9 13 2 12 9 11 11 9 12 1Z',
);
export function build(stage: HTMLElement) {
  stage.setAttribute('role', 'region');
  stage.setAttribute('aria-label', 'Interactive sculpture');
  document.querySelector('.topbar')!.setAttribute('role', 'banner');
  const html = `<button id="seed" aria-label="Open the core to discover the portfolio" aria-describedby="instruction"></button>
    <div id="atlas" role="group" aria-label="Choose a facet">
    ${chapters.map((c, i) => `<button ${i < 7 ? `data-chapter="${c.id}"` : 'id="portrait"'} aria-controls="${i < 7 ? c.id : 'top'}" class="facet"><span>${i === 7 ? '' : `<small>${number(i)}</small>`}${c.name}</span></button>`).join('')}
    </div>
    <div id="stones" role="group" aria-label="Select an entry"></div>
    <button id="return-core" aria-label="Return to the seven facets"></button>
    <div class="opening"><h1>The <i>Cognitive Core</i></h1>
      <button id="invitation" tabindex="-1">${rose}<span>Click to unfold</span>${rose}</button>
    </div>
    <div id="lift-hint" aria-hidden="true"></div>
    <div id="entry-name" aria-hidden="true"></div>`;
  stage.insertAdjacentHTML('beforeend', html);
  if (matchMedia('(pointer:coarse)').matches) {
    document.querySelector('#invitation span')!.textContent = 'Tap to unfold';
  }
  const motion = document.getElementById('motion')!;
  motion.insertAdjacentHTML(
    'beforebegin',
    `
    <span class="byline core-ui">${meta.role} — ${meta.company}</span>
    <button id="guide" class="core-ui" aria-label="How to explore" aria-haspopup="dialog">?</button>`,
  );
  stage.insertAdjacentHTML(
    'afterend',
    `<button class="core-ui" id="back">${svg('M9 5 2 12 9 19 M2 12H22')}<span>All facets</span></button>
    <div class="core-ui" id="instrument" role="region" aria-label="View controls">
    <div id="instruction"><span>${drag}<span>Drag to turn</span></span><span>${z}<span>Scroll to zoom</span></span><span>${select}<span>Click to open</span></span></div>
    <div class="lens">
      <button id="far" aria-label="Zoom out">${svg('M5 12h14')}</button>
      <button id="origin" aria-label="100%, reset rotation and zoom" title="Reset view">100%</button>
      <button id="near" aria-label="Zoom in">${svg('M5 12h14M12 5v14')}</button>
    </div></div>
    <dialog id="how" aria-labelledby="how-title">
      <form method="dialog"><button aria-label="Close guide">${svg('M5 5L19 19M19 5L5 19')}</button></form>
      <h2 id="how-title">Inside the <i>core</i></h2>
      <p>Click or tap the crystal to unfold it. For a slower reveal, hold the crystal, then drag up or down. The seven outer facets lead to different chapters. The centre opens my profile.</p>
      <p>Drag to turn. Pinch or use the wheel to zoom. Select the percentage to reset the view. In a chapter, choose a numbered piece to read its story.</p>
      <p>Use Tab to reach each facet, Enter to open it and Escape to go back. The arrow keys rotate the sculpture, + and − zoom, and Home resets the view.</p>
    </dialog>`,
  );
  if (matchMedia('(pointer:coarse)').matches) {
    document.querySelector('#instruction>span:nth-child(2) span')!.textContent =
      'Pinch to zoom';
    document.querySelector('#instruction>span:last-child span')!.textContent =
      'Tap to open';
  }
}
