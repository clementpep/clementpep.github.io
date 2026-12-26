import type { Lang } from '../data/briefs.ts';
import { meta } from '../data/content.ts';

// Public snapshot from https://github.com/clementpep?tab=achievements.
// These are the tiers displayed by GitHub. ×4 is a tier, not four badges.
// Artwork from GitHub is kept locally, with original URLs below.
const badges = [
  // https://github.githubassets.com/assets/pull-shark-gold-90985540b385.png
  ['pull-shark', 'Pull Shark', 4],
  // https://github.githubassets.com/assets/pair-extraordinaire-gold-5335a3b8ae7d.png
  ['pair-extraordinaire', 'Pair Extraordinaire', 4],
  // https://github.githubassets.com/assets/quickdraw-default--light-medium-5450fadcbe37.png
  ['quickdraw', 'Quickdraw', 1],
  // https://github.githubassets.com/assets/yolo-default-be0bbff04951.png
  ['yolo', 'YOLO', 1],
  // https://github.githubassets.com/assets/public-sponsor-default-9fa68986b057.png
  ['public-sponsor', 'Public Sponsor', 1],
] as const;

// public_repos from https://api.github.com/users/clementpep at the same check.
const publicRepos = 14;

export function achievements(lang: Lang): string {
  const labels = {
    en: ['Badges', 'Public repositories', 'Tier'],
    es: ['Insignias', 'Repositorios públicos', 'Nivel'],
    fr: ['Badges', 'Dépôts publics', 'Niveau'],
  }[lang];
  const links = badges
    .map(([id, name, tier]) => {
      const title = tier > 1 ? `${name} · ${labels[2]} ${tier}` : name;
      return `<li><a href="${meta.github}?achievement=${id}&amp;tab=achievements" aria-label="${title}" title="${title}">
        <span class="gh-emblem"><img src="/badges/${id}.png" width="72" height="72" alt="" loading="lazy" decoding="async">
        ${tier > 1 ? `<b aria-hidden="true">×${tier}</b>` : ''}</span>
        <span class="gh-award-title">${name}</span>
      </a></li>`;
    })
    .join('');
  return `<div class="gh-awards">
    <div class="gh-counts">
      <a href="${meta.github}?tab=repositories"><strong>${publicRepos}</strong> ${labels[1]}</a>
      <a href="${meta.github}?tab=achievements"><strong>${badges.length}</strong> ${labels[0]}</a>
    </div>
    <ul aria-label="${labels[0]}">${links}</ul>
    <a class="gh-handle" href="${meta.github}" rel="me">@clementpep <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.25" aria-hidden="true"><path d="M1 11 11 1M2 1h9v9"/></svg></a>
  </div>`;
}
