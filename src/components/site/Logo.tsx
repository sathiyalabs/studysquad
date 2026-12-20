import Link from 'next/link';

const MARK_PATHS = [
  'M14 2.5L24.5 8.5V19.5L14 25.5L3.5 19.5V8.5L14 2.5Z',
  'M9.5 11.5C9.5 10.1 10.6 9 12 9H16C17.4 9 18.5 10.1 18.5 11.5C18.5 12.9 17.4 13.7 14 14C10.6 14.3 9.5 15.1 9.5 16.5C9.5 17.9 10.6 19 12 19H16C17.4 19 18.5 17.9 18.5 16.5',
];

/** StudySquad's hexagon S mark, with its dot in the turmeric of the woven rugs. */
export function LogoMark({
  size = 28,
  className = '',
  stroke = 'currentColor',
}: {
  size?: number;
  className?: string;
  stroke?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 31"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {MARK_PATHS.map((d) => (
        <path
          key={d}
          d={d}
          stroke={stroke}
          strokeWidth={2.3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      <circle cx="14" cy="27.4" r="3.4" fill="#e8a831" />
    </svg>
  );
}

export function Logo({ href = '/', className = '' }: { href?: string; className?: string }) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center gap-2 rounded-lg text-ink ${className}`}
      aria-label="StudySquad home"
    >
      <LogoMark size={26} />
      <span className="font-display text-[1.2rem] font-semibold tracking-[-0.01em]">StudySquad</span>
    </Link>
  );
}
