import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, CalendarClock, Calculator, Check, Library, Play, Users } from 'lucide-react';
import { SITE } from '@/config/site.config';
import { INSTITUTIONS } from '@/config/institutions';
import { LIBRARY_RESOURCES, getResourceById } from '@/config/library-catalog';
import { ResourceCard } from '@/components/library/ResourceCard';
import libraryShot from '../../../public/media/library-hall.webp';
import seatedShot from '../../../public/media/film-seated.webp';
import overviewShot from '../../../public/media/app-overview.webp';
import sgpaShot from '../../../public/media/app-grades.webp';
import posterShot from '../../../public/media/film-poster.webp';

const FEATURES = [
  {
    icon: Users,
    eyebrow: 'The library',
    title: 'A library you can walk into.',
    body: 'Walk through a calm 3D study hall and sit at a four-seat table. Your voice only reaches the people at your table, and everyone shares one focus timer.',
    points: ['Quiet four-seat tables', 'Voice stays at your table', 'Shared Pomodoro timer'],
    image: seatedShot,
    alt: 'A student seated at a study table in the StudySquad 3D library, with a 25-minute focus timer at the bottom.',
  },
  {
    icon: CalendarClock,
    eyebrow: 'The planner',
    title: 'Your exams, counted down.',
    body: 'Add your exams and the days count down by themselves. Track each subject unit by unit, and plan what to study today.',
    points: ['Exam countdowns', 'Unit-by-unit syllabus tracker', 'Daily study plan'],
    image: overviewShot,
    alt: 'The StudySquad overview with a 9-day countdown to a Data Structures exam, today’s focus list and four upcoming exams.',
  },
  {
    icon: Calculator,
    eyebrow: 'The grade predictor',
    title: 'Numbers that add up.',
    body: 'Enter your internal marks and see the end-semester score you need for the grade you want. Change the courses, credits and weights to match your college.',
    points: ['Works on a 10-point or 4-point scale', 'Editable courses and weights', 'Shows the marks you still need'],
    image: sgpaShot,
    alt: 'The StudySquad grade predictor with a sample course list, internal marks and the end-semester score each course needs.',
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

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="site-grid-bg pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-6xl gap-12 px-5 pt-12 pb-16 sm:px-8 md:pt-20 lg:grid-cols-[1.02fr_1fr] lg:items-center lg:gap-14 lg:pb-24">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-3 py-1 text-sm font-medium text-ink-2">
              <span className="h-2 w-2 rounded-full bg-brand" aria-hidden="true" />
              Free for students at any college
            </p>
            <h1 className="site-display mt-6 text-[2.6rem] text-ink sm:text-6xl lg:text-[4.1rem]">
              Study together,
              <br />
              from any campus<span className="text-brand">.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-ink-2">
              StudySquad is a quiet 3D library where you study with friends at four-seat tables, a
              planner that counts down to your exams, and a shelf of open textbooks and good
              reading. It works on your phone too.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link href="/sign-in?mode=join" className="site-btn site-btn-primary h-12 px-6 text-base">
                Join free
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/library" className="site-btn site-btn-secondary h-12 px-6 text-base">
                Browse the library
              </Link>
            </div>
            <Link
              href="/watch"
              className="group mt-6 inline-flex min-h-11 items-center gap-3 text-sm font-medium text-ink-2 hover:text-ink"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-brand text-ink transition-transform group-hover:scale-105">
                <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true" />
              </span>
              Watch the {SITE.launchFilm.durationLabel.replace(' seconds', '-second')} launch film
            </Link>
          </div>

          <div className="relative">
            <div className="overflow-hidden rounded-[22px] border border-line bg-ink shadow-[0_30px_80px_rgba(20,20,20,0.18)]">
              <Image
                src={libraryShot}
                alt="The StudySquad 3D library: a student stands on a round woven rug, with labelled study tables, tall bookcases and evening light from the windows behind."
                priority
                placeholder="blur"
                sizes="(min-width: 1024px) 560px, 100vw"
                className="h-auto w-full"
              />
            </div>
            <div className="absolute -bottom-6 left-4 hidden w-56 rounded-2xl border border-line bg-card p-4 shadow-[0_18px_40px_rgba(20,20,20,0.14)] sm:block lg:-left-8">
              <p className="site-label text-muted">Table 1 · Co-Ed</p>
              <p className="mt-2 text-sm font-semibold text-ink">4 seats, 1 focus timer</p>
              <div className="mt-3 flex gap-1.5" aria-hidden="true">
                <span className="h-7 w-7 rounded-full bg-ink" />
                <span className="h-7 w-7 rounded-full bg-brand" />
                <span className="h-7 w-7 rounded-full border border-dashed border-[#b8b2a8]" />
                <span className="h-7 w-7 rounded-full border border-dashed border-[#b8b2a8]" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="scroll-mt-20 border-t border-line bg-card/50">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
          <div className="max-w-2xl">
            <p className="site-label text-brand-ink">What you get</p>
            <h2 className="site-display mt-3 text-4xl text-ink sm:text-5xl">One place for the whole semester.</h2>
            <p className="mt-4 text-lg leading-8 text-ink-2">
              Studying alone is hard and group chats are noisy. StudySquad gives you the quiet of a
              library with your friends one seat away.
            </p>
          </div>

          <div className="mt-16 space-y-20 lg:space-y-28">
            {FEATURES.map((f, i) => (
              <div
                key={f.title}
                className={`grid items-center gap-10 lg:grid-cols-2 lg:gap-16 ${i % 2 === 1 ? 'lg:[&>*:first-child]:order-2' : ''}`}
              >
                <div className="overflow-hidden rounded-[20px] border border-line bg-ink shadow-[0_20px_50px_rgba(20,20,20,0.12)]">
                  <Image src={f.image} alt={f.alt} placeholder="blur" sizes="(min-width: 1024px) 540px, 100vw" className="h-auto w-full" />
                </div>
                <div>
                  <p className="inline-flex items-center gap-2 text-sm font-semibold text-brand-ink">
                    <f.icon className="h-4 w-4" aria-hidden="true" />
                    {f.eyebrow}
                  </p>
                  <h3 className="site-display mt-3 text-3xl text-ink sm:text-4xl">{f.title}</h3>
                  <p className="mt-4 text-lg leading-8 text-ink-2">{f.body}</p>
                  <ul className="mt-6 space-y-2.5">
                    {f.points.map((p) => (
                      <li key={p} className="flex items-start gap-3 text-[0.98rem] text-ink">
                        <Check className="mt-0.5 h-5 w-5 shrink-0 text-brand" aria-hidden="true" />
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Library preview */}
      <section className="border-t border-line">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 text-sm font-semibold text-brand-ink">
                <Library className="h-4 w-4" aria-hidden="true" />
                The reading library
              </p>
              <h2 className="site-display mt-3 text-4xl text-ink sm:text-5xl">A shelf you can trust.</h2>
              <p className="mt-4 text-lg leading-8 text-ink-2">
                Textbooks, revision notes, practice questions and good books to read for fun. Every
                item shows where it comes from and what its licence allows.
              </p>
            </div>
            <Link href="/library" className="site-btn site-btn-secondary self-start md:self-auto">
              Browse all {LIBRARY_RESOURCES.length} resources
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((r) => (
              <ResourceCard key={r.id} resource={r} />
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-20 border-t border-line bg-card/50">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
          <p className="site-label text-brand-ink">How it works</p>
          <h2 className="site-display mt-3 max-w-2xl text-4xl text-ink sm:text-5xl">Ready in about a minute.</h2>
          <ol className="mt-12 grid gap-5 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="site-card p-6">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-ink font-mono text-sm font-semibold text-white">
                  {i + 1}
                </span>
                <h3 className="mt-5 text-xl font-semibold tracking-[-0.02em] text-ink">{s.title}</h3>
                <p className="mt-2 leading-7 text-ink-2">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Any campus */}
      <section className="border-t border-line">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:py-28">
          <div>
            <p className="site-label text-brand-ink">Any college, any course</p>
            <h2 className="site-display mt-3 text-4xl text-ink sm:text-5xl">Built for your campus, whichever it is.</h2>
            <p className="mt-4 text-lg leading-8 text-ink-2">
              Choose your college, programme and year, and StudySquad labels your profile and
              suggests subjects to match. Your courses, credits and exam weights are yours to edit,
              because every college grades differently.
            </p>
            <p className="mt-4 text-sm leading-6 text-muted">
              The college list holds names only. StudySquad isn’t affiliated with any of them.{' '}
              <Link href="/about#institutions" className="font-medium text-ink underline underline-offset-4">
                How the list works
              </Link>
            </p>
          </div>
          <ul className="flex flex-wrap gap-2.5" aria-label="Some of the colleges students can choose">
            {institutionNames.map((n) => (
              <li key={n} className="rounded-full border border-line bg-card px-4 py-2 text-sm text-ink-2">
                {n}
              </li>
            ))}
            <li className="rounded-full border border-dashed border-[#b8b2a8] px-4 py-2 text-sm text-muted">
              + add yours
            </li>
          </ul>
        </div>
      </section>

      {/* Film */}
      <section className="border-t border-line bg-ink text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1.3fr] lg:items-center lg:py-24">
          <div>
            <p className="site-label text-[#f6a676]">The launch film</p>
            <h2 className="site-display mt-3 text-4xl sm:text-5xl">
              StudySquad in {SITE.launchFilm.durationLabel.replace(' seconds', '')} seconds.
            </h2>
            <p className="mt-4 text-lg leading-8 text-white/75">
              A short tour of the planner, the grade predictor and the 3D library, with sound.
            </p>
            <Link href="/watch" className="site-btn site-btn-brand mt-8 h-12 px-6 text-base">
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              Watch the film
            </Link>
          </div>
          <Link
            href="/watch"
            className="group relative block overflow-hidden rounded-[20px] border border-white/15"
            aria-label="Watch the StudySquad launch film"
          >
            <Image src={posterShot} alt="" placeholder="blur" sizes="(min-width: 1024px) 640px, 100vw" className="h-auto w-full" />
            <span className="absolute inset-0 flex items-center justify-center bg-black/10 transition-colors group-hover:bg-black/20" aria-hidden="true">
              <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-brand text-ink shadow-lg transition-transform group-hover:scale-105">
                <Play className="ml-1 h-7 w-7 fill-current" />
              </span>
            </span>
          </Link>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-line">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:py-28">
          <div>
            <p className="site-label text-brand-ink">Questions</p>
            <h2 className="site-display mt-3 text-4xl text-ink sm:text-5xl">Good to know.</h2>
          </div>
          <div className="divide-y divide-line border-y border-line">
            {FAQ.map((item) => (
              <details key={item.q} className="group py-1">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 text-lg font-medium text-ink [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <span className="relative h-4 w-4 shrink-0" aria-hidden="true">
                    <span className="absolute left-0 top-1/2 h-0.5 w-4 -translate-y-1/2 bg-ink" />
                    <span className="absolute left-1/2 top-0 h-4 w-0.5 -translate-x-1/2 bg-ink transition-transform group-open:scale-y-0" />
                  </span>
                </summary>
                <p className="pb-5 pr-8 leading-7 text-ink-2">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Final call to action */}
      <section className="border-t border-line">
        <div className="mx-auto max-w-6xl px-5 py-20 text-center sm:px-8 lg:py-24">
          <h2 className="site-display text-5xl text-ink sm:text-6xl">
            Pull up a chair<span className="text-brand">.</span>
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-lg leading-8 text-ink-2">
            Free for every student. Bring your friends, or find a quiet table on your own.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link href="/sign-in?mode=join" className="site-btn site-btn-primary h-12 px-7 text-base">
              Join free
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/library" className="site-btn site-btn-secondary h-12 px-7 text-base">
              Browse the library
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
