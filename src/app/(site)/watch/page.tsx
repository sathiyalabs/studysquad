import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { SITE } from '@/config/site.config';
import { FilmPlayer } from '@/components/watch/FilmPlayer';

export const metadata: Metadata = {
  title: 'Watch the launch film',
  description: 'A 47-second tour of StudySquad: the exam planner, the grade predictor and the 3D library.',
  openGraph: {
    type: 'video.other',
    title: 'StudySquad launch film',
    videos: [{ url: SITE.launchFilm.src, width: SITE.launchFilm.width, height: SITE.launchFilm.height, type: 'video/mp4' }],
    images: [{ url: SITE.launchFilm.poster, width: 1920, height: 1080 }],
  },
};

const SCENES = [
  { time: '0:00', text: 'A study brief is typed: “Core Finals · PPS pointers and recursion”. Then: “Now your squad is live.”' },
  { time: '0:04', text: 'The overview screen, with exams counting down in days. “Your exams, counted down.”' },
  { time: '0:10', text: 'The syllabus tracker, unit by unit. “Your syllabus, unit by unit.”' },
  { time: '0:13', text: 'The grade predictor adds up internal marks. “Numbers that add up.”' },
  { time: '0:16', text: 'The same screens switch between colour themes. “Every theme.” Then desktop and phone layouts: “Every screen.”' },
  { time: '0:24', text: 'Black screen: “Pull up a chair.” The 3D library opens. A student walks to a four-seat table and sits down; a shared focus timer appears.' },
  { time: '0:33', text: 'The landing page. “A library you can walk into.” Then: “One library.”' },
  { time: '0:38', text: 'A fast montage of six screens, ending on the StudySquad mark and “Quietly brilliant.”' },
] as const;

export default function WatchPage() {
  const film = SITE.launchFilm;
  return (
    <div className="mx-auto max-w-6xl px-5 pb-24 pt-10 sm:px-8 md:pt-14">
      <header className="max-w-3xl">
        <p className="site-label text-brand-ink">Launch film · {film.durationLabel} · with sound</p>
        <h1 className="site-display mt-3 text-4xl text-ink sm:text-5xl">StudySquad, in one short film.</h1>
        <p className="mt-4 text-lg leading-8 text-ink-2">
          The planner, the grade predictor and the 3D library, the way they look in the app.
        </p>
      </header>

      <div className="mt-10">
        <FilmPlayer src={film.src} poster={film.poster} width={film.width} height={film.height} title="StudySquad launch film" />
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-[1.3fr_1fr]">
        <section aria-labelledby="scenes-heading">
          <h2 id="scenes-heading" className="text-2xl font-semibold tracking-[-0.02em] text-ink">
            What’s on screen
          </h2>
          <p className="mt-2 text-sm text-muted">
            The film has music and sound effects but no speech. This is a written description of each scene.
          </p>
          <ol className="mt-6 divide-y divide-line border-y border-line">
            {SCENES.map((s) => (
              <li key={s.time} className="grid grid-cols-[56px_1fr] gap-4 py-4">
                <span className="font-mono text-sm text-muted">{s.time}</span>
                <span className="leading-7 text-ink-2">{s.text}</span>
              </li>
            ))}
          </ol>
        </section>
        <aside className="site-card h-fit p-6">
          <h2 className="text-xl font-semibold tracking-[-0.02em] text-ink">Try it yourself</h2>
          <p className="mt-2 leading-7 text-ink-2">
            Everything in the film is free. Sign in, pick your college and take a seat.
          </p>
          <Link href="/sign-in?mode=join" className="site-btn site-btn-primary mt-5 w-full">
            Join free
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link href="/library" className="site-btn site-btn-secondary mt-3 w-full">
            Browse the library
          </Link>
        </aside>
      </div>
    </div>
  );
}
