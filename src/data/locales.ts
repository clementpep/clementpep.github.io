import type { Lang } from './briefs.ts';

export const languages = ['en', 'es', 'fr'] as const satisfies readonly Lang[];
export const locales = {
  en: {
    path: '/',
    name: 'English',
    role: 'Head of AI',
    description:
      'Head of AI at Snetor and Forward Deployed Engineer. I design, code and deploy AI tools with the teams who use them.',
  },
  es: {
    path: '/es/',
    name: 'Español',
    role: 'Director de IA',
    description:
      'Director de IA en Snetor y Forward Deployed Engineer. Diseño, programo y despliego herramientas de IA con los equipos que las usan.',
  },
  fr: {
    path: '/fr/',
    name: 'Français',
    role: 'Directeur IA',
    description:
      'Directeur IA chez Snetor et Forward Deployed Engineer. Je conçois, code et déploie des outils d’IA avec les équipes qui les utilisent.',
  },
} as const satisfies Record<
  Lang,
  { path: string; name: string; role: string; description: string }
>;
export function isLanguage(value: string | undefined): value is Lang {
  return !!value && Object.hasOwn(locales, value);
}
