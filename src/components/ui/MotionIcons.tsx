'use client';

import { motion } from 'framer-motion';

export function AnimatedDoorIcon({
  isOpen = false,
  className = 'h-4 w-4',
}: {
  isOpen?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 20V4a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v16" />
      <motion.path
        d="M15 4v16"
        initial={false}
        animate={{ rotateY: isOpen ? 48 : 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 20 }}
      />
      <motion.circle
        cx={isOpen ? 18.5 : 12.5}
        cy="12"
        r="0.9"
        fill="currentColor"
        initial={false}
        animate={{ cx: isOpen ? 18 : 12.5 }}
        transition={{ type: 'spring', stiffness: 260, damping: 20 }}
      />
      <path d="M3 20h18" />
    </svg>
  );
}

export function AnimatedHangerIcon({
  active = false,
  className = 'h-5 w-5',
}: {
  active?: boolean;
  className?: string;
}) {
  return (
    <motion.svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      animate={{ rotate: active ? [0, -6, 6, 0] : 0 }}
      transition={{ duration: 0.45, ease: 'easeInOut' }}
      style={{ transformOrigin: '12px 6px' }}
      aria-hidden="true"
    >
      <path d="M12 6a2 2 0 1 0-2-2c0 1.2 2 1.6 2 3v1" />
      <path d="M3.5 16.5 12 10l8.5 6.5a1.2 1.2 0 0 1-.7 2.2H4.2a1.2 1.2 0 0 1-.7-2.2Z" />
    </motion.svg>
  );
}

export function AnimatedFloorCompassIcon({
  className = 'h-3.5 w-3.5',
}: {
  className?: string;
}) {
  return (
    <motion.svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      animate={{ rotate: [0, 360] }}
      transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <polygon points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5" fill="currentColor" fillOpacity="0.25" />
    </motion.svg>
  );
}

export function AnimatedAudioBarsIcon({
  active = false,
  className = 'h-3.5 w-3.5',
}: {
  active?: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
      {[
        { x: 6, lo: 10, hi: 5 },
        { x: 12, lo: 8, hi: 3 },
        { x: 18, lo: 11, hi: 6 },
      ].map((bar, idx) => (
        <motion.line
          key={bar.x}
          x1={bar.x}
          x2={bar.x}
          y1={active ? bar.hi : 12}
          y2={active ? 24 - bar.hi : 12}
          animate={
            active
              ? { y1: [bar.lo, bar.hi, bar.lo], y2: [24 - bar.lo, 24 - bar.hi, 24 - bar.lo] }
              : { y1: 11, y2: 13 }
          }
          transition={
            active
              ? { duration: 0.65, repeat: Infinity, delay: idx * 0.14, ease: 'easeInOut' }
              : { duration: 0.2 }
          }
        />
      ))}
    </svg>
  );
}
