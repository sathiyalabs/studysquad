'use client';

import { AnimatePresence, motion } from 'framer-motion';

interface RollingNumberProps {
  value: string | number;
  className?: string;
}

export function RollingNumber({ value, className = '' }: RollingNumberProps) {
  const str = String(value);

  return (
    <span className={`inline-flex items-baseline tabular-nums ${className}`}>
      {str.split('').map((char, idx) => {
        if (!/[0-9]/.test(char)) {
          return <span key={`sep-${idx}`}>{char}</span>;
        }
        return (
          <span
            key={`slot-${idx}`}
            className="relative inline-block overflow-hidden align-baseline"
            style={{ height: '1.15em', lineHeight: '1.15em' }}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={`${idx}-${char}`}
                initial={{ y: '65%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                exit={{ y: '-65%', opacity: 0 }}
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="inline-block"
              >
                {char}
              </motion.span>
            </AnimatePresence>
          </span>
        );
      })}
    </span>
  );
}
