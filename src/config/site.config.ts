/**
 * Site-wide facts. Edit these in one place.
 * Nothing here claims a partnership with any college or university.
 */
export const SITE = {
  name: 'StudySquad',
  tagline: 'Quietly brilliant.',
  description:
    'StudySquad is a free study space for college students: a shared 3D library with quiet four-seat tables, an exam and syllabus planner, a grade predictor, and a library of open textbooks and reading.',
  url:
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    // On Vercel, fall back to the project's production address so share previews work.
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : 'http://localhost:3000'),
  repoUrl: 'https://github.com/sathiyalabs/studysquad',
  version: '0.1.0',
  /** The approved launch film. Override with NEXT_PUBLIC_LAUNCH_FILM_URL to serve it from a CDN. */
  launchFilm: {
    src: process.env.NEXT_PUBLIC_LAUNCH_FILM_URL?.trim() || '/media/studysquad-launch-film.mp4',
    poster: '/media/film-poster.webp',
    durationLabel: '47 seconds',
    width: 1920,
    height: 1080,
  },
} as const;

export const SITE_NAV = [
  { href: '/library', label: 'Library' },
  { href: '/#features', label: 'Features' },
  { href: '/watch', label: 'Watch the film' },
  { href: '/about', label: 'About' },
] as const;
