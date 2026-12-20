/**
 * The woven border from the rugs in the 3D library: madder edges, an ivory guard line and a
 * run of turmeric and ivory lozenges on indigo. Used sparingly, where one part of a page
 * hands over to the next.
 */
export function WovenBand({ className = '', height = 18 }: { className?: string; height?: number }) {
  const id = `woven-${height}`;
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className={`block w-full ${className}`}
      height={height}
      preserveAspectRatio="none"
    >
      <defs>
        <pattern id={id} width="28" height="18" patternUnits="userSpaceOnUse">
          <rect width="28" height="18" fill="#1c2747" />
          <rect width="28" height="2" y="0" fill="#a63a2c" />
          <rect width="28" height="2" y="16" fill="#a63a2c" />
          <rect width="28" height="1" y="3" fill="#e9dfcb" opacity="0.85" />
          <rect width="28" height="1" y="14" fill="#e9dfcb" opacity="0.85" />
          <path d="M7 5.5 L11 9 L7 12.5 L3 9 Z" fill="#e8a831" />
          <path d="M21 6.5 L23.5 9 L21 11.5 L18.5 9 Z" fill="#e9dfcb" />
        </pattern>
      </defs>
      <rect width="100%" height={height} fill={`url(#${id})`} />
    </svg>
  );
}

/** A single lozenge, the smallest piece of the woven pattern, for bullets and markers. */
export function Lozenge({ className = '', color = '#e8a831', size = 10 }: { className?: string; color?: string; size?: number }) {
  return (
    <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 10 10" className={className}>
      <path d="M5 0.5 L9.5 5 L5 9.5 L0.5 5 Z" fill={color} />
    </svg>
  );
}
