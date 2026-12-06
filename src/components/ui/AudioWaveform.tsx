'use client';

import { motion } from 'framer-motion';

interface AudioWaveformProps {
  active?: boolean;
  color?: string;
}

const BARS = [
  { min: 0.25, max: 0.85, dur: 0.65 },
  { min: 0.35, max: 1.0, dur: 0.52 },
  { min: 0.2, max: 0.78, dur: 0.74 },
  { min: 0.3, max: 0.92, dur: 0.58 },
];

export function AudioWaveform({
  active = true,
  color = 'currentColor',
}: AudioWaveformProps) {
  return (
    <span
      data-testid="audio-waveform"
      aria-hidden="true"
      className="inline-flex h-3.5 items-center gap-[2px]"
    >
      {BARS.map((bar, idx) => (
        <motion.span
          key={idx}
          className="w-[2px] rounded-full"
          style={{ backgroundColor: color, height: '100%', originY: 0.5 }}
          animate={
            active
              ? { scaleY: [bar.min, bar.max, bar.min * 1.1, bar.min] }
              : { scaleY: 0.2 }
          }
          transition={
            active
              ? {
                  duration: bar.dur,
                  repeat: Infinity,
                  ease: 'easeInOut',
                  delay: idx * 0.08,
                }
              : { duration: 0.2 }
          }
        />
      ))}
    </span>
  );
}
