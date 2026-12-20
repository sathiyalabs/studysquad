import Image from 'next/image';
import Link from 'next/link';
import { CalendarClock, Calculator, Play, Users } from 'lucide-react';
import { SITE } from '@/config/site.config';
import { INSTITUTIONS } from '@/config/institutions';
import { LIBRARY_RESOURCES, getResourceById } from '@/config/library-catalog';
import { ResourceCard } from '@/components/library/ResourceCard';
import { Lozenge, WovenBand } from '@/components/site/WovenBand';
import libraryShot from '../../../public/media/library-hall.webp';
import seatedShot from '../../../public/media/hall-table.webp';
import overviewShot from '../../../public/media/app-overview.webp';
import sgpaShot from '../../../public/media/app-grades.webp';
import posterShot from '../../../public/media/film-poster.webp';

const FEATURES = [
  {
    icon: Users,
    eyebrow: 'The library',
    title: 'Sit at a table with your friends.',
    body: 'Walk through a calm 3D study hall and sit at a four-seat table. Your voice only reaches the people at your table, and everyone shares one focus timer.',
    points: ['Quiet four-seat tables', 'Voice stays at your table', 'Shared Pomodoro timer'],
    image: seatedShot,
    alt: 'A student walks up to Table 2 in the StudySquad 3D library, with bookcases and tall windows behind and the table labels and minimap on screen.',
  },
  {
    icon: CalendarClock,
    eyebrow: 'The planner',
    title: 'See how many days you have left.',
    body: 'Add your exams and the days count down by themselves. Track each subject unit by unit, and plan what to study today.',
    points: ['Exam countdowns', 'Unit-by-unit syllabus tracker', 'Daily study plan'],
    image: overviewShot,
    alt: 'Your desk in StudySquad with sample data: a 9-day countdown to a Data Structures exam, today’s focus list and four upcoming exams.',
  },
  {
    icon: Calculator,
    eyebrow: 'The grade predictor',
    title: 'Know the marks you still need.',
    body: 'Enter your internal marks and see the end-semester score you need for the grade you want. Change the courses, credits and weights to match your college.',
    points: ['Works on a 10-point or 4-point scale', 'Editable courses and weights', 'Shows the marks you still need'],
    image: sgpaShot,
    alt: 'The StudySquad grade predictor with a sample first-year course list, internal marks and the end-semester score each course needs.',
  },
] as const;

const STEPS = [
  {
    title: 'Sign in',
    body: 'Use Google or a six-digit email code, or try it straight away as a guest. No password to remember.',
  },
  {
    title: 'Tell us where you study',
    body: 'Pick your college, course and year. If your college isn’t listed, type its name.',
  },
  {
    title: 'Pull up a chair',
    body: 'Open the library, join a friend’s table with a room code, or plan your week.',
  },
] as const;

const FAQ = [
  {
    q: 'Is StudySquad free?',
    a: 'Yes. Everything on this site is free to use, and the code is open on GitHub.',
  },
  {
    q: 'Does my college need to sign up?',
    a: 'No. Any student can join. StudySquad is an independent project and isn’t run by, partnered with or endorsed by any college. You choose your college so the app can label your profile and suggest subjects.',
  },
  {
    q: 'Where do the books come from?',
    a: 'Openly licensed textbooks from publishers such as OpenStax, public-domain classics from Project Gutenberg, books their authors share free online, and notes and practice questions written for StudySquad. Every item shows its source and licence. We never upload copyrighted books.',
  },
  {
    q: 'Will the 3D library work on my phone?',
    a: 'Yes, on most recent phones. The library adapts its quality to your device, and the planner, grade predictor and reading library work on any phone without 3D.',
  },
  {
    q: 'What do you keep about me?',
    a: 'Your name and email address to sign you in. Your plans, marks and college choice are saved in your own browser unless the site owner connects a database. The About page has the details.',
  },
] as const;

const FEATURED_IDS = [
  'openstax-calculus-1',
  'beej-c',
  'notes-c-pointers',
  'practice-derivatives',
  'algorithms-erickson',
  'gitanjali',
];

export default function HomePage() {
  const featured = FEATURED_IDS.map((id) => getResourceById(id)).filter((r) => r !== undefined);
  // A spread of the list, not the first few: IITs, NITs, state universities, arts, medical and law colleges.
  const SHOWCASE = ['iit-madras', 'nit-trichy', 'anna-university', 'srm-ktr', 'du', 'jadavpur', 'iiit-hyderabad', 'vit-vellore', 'osmania', 'christ-bengaluru', 'cusat', 'coep', 'mcc', 'aiims-delhi'];
  const institutionNames = SHOWCASE.map((id) => INSTITUTIONS.find((i) => i.id === id))
    .filter((i): i is (typeof INSTITUTIONS)[number] => Boolean(i))
    .map((i) => i.short ?? i.name);
  const filmSeconds = SITE.launchFilm.durationLabel.replace(' seconds', '');

  return (
    <>
      {/* Hero: the reading room itself, at night, with its window light. */}
      <section className="site-on-night relative overflow-hidden bg-night text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 pt-14 pb-0 sm:px-8 md:pt-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] lg:gap-12 lg:pt-24">
          <div className="lg:pb-24">
            <h1 className="site-display text-[2.7rem] sm:text-[3.6rem] lg:text-[4.2rem]">
              A quiet library for every college in India.
            </h1>
            <p className="mt-6 max-w-[34rem] text-[1.2rem] leading-8 text-white/80">
              Sit at a four-seat table with your friends, count down to your exams, and read open
              textbooks. Free, and it works on your phone.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <Link href="/sign-in?mode=join" className="site-btn site-btn-primary h-[52px] px-7 text-[1.05rem]">
                Join free
              </Link>
              <Link href="/library" className="site-btn site-btn-secondary h-[52px] px-7 text-[1.05rem]">
                Browse the library
              </Link>
            </div>
            <Link
              href="/watch"
              className="group mt-8 inline-flex min-h-11 items-center gap-3 text-[1rem] font-medium text-white/85 hover:text-white"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-brand text-night transition-transform group-hover:scale-105">
                <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true" />
              </span>
              Watch the {filmSeconds}-second launch film
            </Link>
          </div>

          <figure className="relative -mx-5 sm:mx-0 lg:-mr-[max(2rem,calc((100vw-72rem)/2+2rem))] lg:self-stretch">
            <div className="h-full overflow-hidden border-white/10 sm:rounded-t-xl sm:border sm:border-b-0 lg:min-h-[560px]">
              <Image
                src={libraryShot}
                alt="The StudySquad 3D library: a student stands on a round woven rug, with labelled study tables, tall bookcases and evening light from the windows behind."
                priority
                placeholder="blur"
                sizes="(min-width: 1024px) 760px, 100vw"
                className="h-auto w-full lg:h-full lg:object-cover lg:object-[42%_70%]"
              />
            </div>
          </figure>
        </div>
      </section>
      <WovenBand />

      {/* What it is for */}
      <section id="features" className="scroll-mt-20">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
          <h2 className="site-display max-w-[16ch] text-[2.4rem] text-ink sm:text-5xl">
            One place for the whole semester.
          </h2>
          <p className="mt-5 max-w-[38rem] text-[1.15rem] leading-8 text-ink-2">
            Studying alone is hard and group chats are noisy. StudySquad gives you the quiet of a
            library, with your friends one seat away.
          </p>

          <div className="mt-16 space-y-20 lg:space-y-24">
            {FEATURES.map((f, i) => (
              <article
                key={f.title}
                className={`grid items-center gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-16 ${i % 2 === 1 ? 'lg:[&>*:first-child]:order-2' : ''}`}
              >
                <div className="overflow-hidden rounded-xl border border-line bg-night shadow-[0_24px_60px_-28px_rgba(18,26,51,0.45)]">
                  <Image src={f.image} alt={f.alt} placeholder="blur" sizes="(min-width: 1024px) 600px, 100vw" className="h-auto w-full" />
                </div>
                <div>
                  <p className="inline-flex items-center gap-2 text-[1rem] font-semibold text-brand-ink">
                    <f.icon className="h-5 w-5" aria-hidden="true" />
                    {f.eyebrow}
                  </p>
                  <h3 className="site-display mt-3 text-[2rem] text-ink sm:text-[2.4rem]">{f.title}</h3>
                  <p className="mt-4 text-[1.1rem] leading-8 text-ink-2">{f.body}</p>
                  <ul className="mt-6 space-y-3">
                    {f.points.map((p) => (
                      <li key={p} className="flex items-center gap-3 text-[1.02rem] text-ink">
                        <Lozenge className="shrink-0" />
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* The shelf */}
      <section className="border-t border-line bg-paper-2/70">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-[40rem]">
              <h2 className="site-display text-[2.4rem] text-ink sm:text-5xl">From the shelf.</h2>
              <p className="mt-5 text-[1.15rem] leading-8 text-ink-2">
                Textbooks, revision notes, practice questions and good books to read for fun. Each
                one says where it comes from and what its licence allows.
              </p>
            </div>
            <Link href="/library" className="site-btn site-btn-secondary self-start md:self-auto">
              See all {LIBRARY_RESOURCES.length} on the shelf
            </Link>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((r) => (
              <ResourceCard key={r.id} resource={r} />
            ))}
          </div>
        </div>
      </section>

      {/* Getting started is a real sequence, so it is numbered. */}
      <section id="how" className="scroll-mt-20 border-t border-line">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-24">
          <h2 className="site-display text-[2.4rem] text-ink sm:text-5xl">Ready in about a minute.</h2>
          <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative border-t-2 border-ink pt-6">
                <span className="font-display text-[2.6rem] font-semibold leading-none text-brand-ink">{i + 1}</span>
                <h3 className="site-title mt-4 text-[1.4rem] text-ink">{s.title}</h3>
                <p className="mt-2 text-[1.02rem] leading-7 text-ink-2">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Any college */}
      <section className="border-t border-line bg-card">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:py-24">
          <div>
            <h2 className="site-display text-[2.4rem] text-ink sm:text-5xl">Whichever college you’re at.</h2>
            <p className="mt-5 text-[1.12rem] leading-8 text-ink-2">
              Pick your college, programme and year, and StudySquad labels your profile and
              suggests subjects to match. Courses, credits and exam weights stay editable, because
              every college grades differently.
            </p>
            <p className="mt-5 text-[0.98rem] leading-7 text-muted">
              The college list holds names only, and StudySquad isn’t affiliated with any of them.{' '}
              <Link href="/about#institutions" className="site-link font-medium">
                How the list works
              </Link>
            </p>
          </div>
          <div>
            <ul className="font-display text-[1.55rem] leading-[1.7] text-ink sm:text-[1.8rem]" aria-label="Some of the colleges students can choose">
              {institutionNames.map((n) => (
                <li key={n} className="inline">
                  {n}
                  <Lozenge className="mx-3 inline-block -translate-y-[3px]" color="#a63a2c" size={9} />
                </li>
              ))}
              <li className="inline text-muted">and yours.</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Film */}
      <section className="site-on-night bg-night text-white">
        <WovenBand />
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1.3fr] lg:items-center lg:py-24">
          <div>
            <h2 className="site-display text-[2.4rem] sm:text-5xl">StudySquad in {filmSeconds} seconds.</h2>
            <p className="mt-5 text-[1.12rem] leading-8 text-white/80">
              A short tour of the planner, the grade predictor and the 3D library, with music. It
              shows the app as it looked at launch.
            </p>
            <Link href="/watch" className="site-btn site-btn-primary mt-8 h-[52px] px-7 text-[1.05rem]">
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              Watch the film
            </Link>
          </div>
          <Link
            href="/watch"
            className="group relative block overflow-hidden rounded-xl border border-white/15"
            aria-label="Watch the StudySquad launch film"
          >
            <Image src={posterShot} alt="" placeholder="blur" sizes="(min-width: 1024px) 640px, 100vw" className="h-auto w-full" />
            <span className="absolute inset-0 flex items-center justify-center bg-night/10 transition-colors group-hover:bg-night/25" aria-hidden="true">
              <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-brand text-night shadow-lg transition-transform group-hover:scale-105">
                <Play className="ml-1 h-7 w-7 fill-current" />
              </span>
            </span>
          </Link>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-line">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:py-28">
          <h2 className="site-display text-[2.4rem] text-ink sm:text-5xl">Good to know.</h2>
          <div className="divide-y divide-line border-y border-line">
            {FAQ.map((item) => (
              <details key={item.q} className="group">
                <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-4 site-title text-[1.2rem] text-ink [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <span className="relative h-4 w-4 shrink-0" aria-hidden="true">
                    <span className="absolute left-0 top-1/2 h-0.5 w-4 -translate-y-1/2 bg-ink" />
                    <span className="absolute left-1/2 top-0 h-4 w-0.5 -translate-x-1/2 bg-ink transition-transform group-open:scale-y-0" />
                  </span>
                </summary>
                <p className="max-w-[40rem] pb-6 pr-8 text-[1.05rem] leading-8 text-ink-2">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Final call to action */}
      <section className="border-t border-line bg-brand-soft">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-8 px-5 py-16 sm:px-8 md:flex-row md:items-center md:justify-between lg:py-20">
          <div>
            <h2 className="site-display text-[2.4rem] text-ink sm:text-5xl">Pull up a chair.</h2>
            <p className="mt-4 max-w-lg text-[1.12rem] leading-8 text-ink-2">
              Free for every student. Bring your friends, or find a quiet table on your own.
            </p>
          </div>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap">
            <Link href="/sign-in?mode=join" className="site-btn site-btn-ink h-[52px] px-7 text-[1.05rem]">
              Join free
            </Link>
            <Link href="/library" className="site-btn site-btn-secondary h-[52px] px-7 text-[1.05rem]">
              Browse the library
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
