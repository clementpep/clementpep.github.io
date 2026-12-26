import type { Lang } from './briefs.ts';

export const languages = ['en', 'es', 'fr'] as const satisfies readonly Lang[];
export const locales = {
  en: {
    path: '/',
    name: 'English',
    role: 'Head of AI',
    description:
      'I lead AI strategy at Snetor and build tools for sales and product teams.',
  },
  es: {
    path: '/es/',
    name: 'Español',
    role: 'Director de IA',
    description:
      'Dirijo la estrategia de IA de Snetor y desarrollo herramientas para los equipos comerciales y de producto.',
  },
  fr: {
    path: '/fr/',
    name: 'Français',
    role: 'Directeur IA',
    description:
      'Je pilote la stratégie IA de Snetor et développe des outils pour les équipes commerciales et produit.',
  },
} as const satisfies Record<
  Lang,
  { path: string; name: string; role: string; description: string }
>;
export function isLanguage(value: string | undefined): value is Lang {
  return !!value && Object.hasOwn(locales, value);
}
