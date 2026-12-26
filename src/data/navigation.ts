// The outer facets use six of the Blender cuts. The seventh nests inside
// the central stone as the orbit opens, and reappears during the next fold.
export const destinations = [
  {
    id: 'track-record',
    en: 'Wavestone',
    es: 'Wavestone',
    fr: 'Wavestone',
    p: 0.18,
    stone: 1,
  },
  { id: 'work', en: 'Snetor', es: 'Snetor', fr: 'Snetor', p: 0.38, stone: 2 },
  {
    id: 'side-projects',
    en: 'Hackathons',
    es: 'Hackathons',
    fr: 'Hackathons',
    p: 0.62,
    stone: 4,
  },
  {
    id: 'certifications',
    en: 'Certifications',
    es: 'Certificaciones',
    fr: 'Certifications',
    p: 0.9,
    stone: 6,
  },
  {
    id: 'activity',
    en: 'GitHub',
    es: 'GitHub',
    fr: 'GitHub',
    p: 0.82,
    stone: 5,
  },
  { id: 'infra', en: 'Azure', es: 'Azure', fr: 'Azure', p: 0.5, stone: 3 },
  { id: 'profile', en: 'Profile', es: 'Perfil', fr: 'Profil', p: 0, stone: 0 },
] as const;
