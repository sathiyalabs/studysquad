import type { Metadata } from 'next';
import Link from 'next/link';
import { SITE } from '@/config/site.config';
import { FilmPlayer } from '@/components/watch/FilmPlayer';
import { WovenBand } from '@/components/site/WovenBand';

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
    <>
      {/* The film plays in a darkened room, like a screening in the library. */}
      <section className="site-on-night bg-night text-white">
        <div className="mx-auto max-w-6xl px-5 pb-14 pt-10 sm:px-8 md:pt-14">
          <header className="max-w-3xl">
            <h1 className="site-display text-[2.4rem] sm:text-[3.2rem]">StudySquad, in one short film.</h1>
            <p className="mt-4 text-[1.12rem] leading-8 text-white/80">
              {film.durationLabel.replace(' seconds', '')} seconds, with music. The planner, the grade predictor and the 3D
              library as they looked at launch.
            </p>
          </header>
          <div className="mt-9">
            <FilmPlayer src={film.src} poster={film.poster} width={film.width} height={film.height} title="StudySquad launch film" />
          </div>
        </div>
        <WovenBand />
      </section>

      <div className="mx-auto max-w-6xl px-5 pb-24 pt-14 sm:px-8">
        <div className="grid gap-10 lg:grid-cols-[1.3fr_1fr]">
          <section aria-labelledby="scenes-heading">
            <h2 id="scenes-heading" className="site-display text-[1.9rem] text-ink">
              What’s on screen
            </h2>
            <p className="mt-2 text-[0.98rem] text-muted">
              The film has music and sound effects but no speech. Here is each scene in words.
            </p>
            <ol className="mt-6 divide-y divide-line border-y border-line">
              {SCENES.map((s) => (
                <li key={s.time} className="grid grid-cols-[60px_1fr] gap-4 py-4">
                  <span className="font-display text-[1rem] font-semibold tabular-nums text-brand-ink">{s.time}</span>
                  <span className="text-[1.02rem] leading-7 text-ink-2">{s.text}</span>
                </li>
              ))}
            </ol>
          </section>
          <aside className="h-fit rounded-xl border border-line bg-card p-6">
            <h2 className="site-title text-[1.35rem] text-ink">Try it yourself</h2>
            <p className="mt-2 text-[1.02rem] leading-7 text-ink-2">
              Everything in the film is free. Sign in, pick your college and take a seat.
            </p>
            <Link href="/sign-in?mode=join" className="site-btn site-btn-primary mt-5 w-full">
              Join free
            </Link>
            <Link href="/library" className="site-btn site-btn-secondary mt-3 w-full">
              Browse the library
            </Link>
          </aside>
        </div>
      </div>
    </>
  );
}
