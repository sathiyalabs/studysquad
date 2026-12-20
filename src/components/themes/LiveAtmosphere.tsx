'use client';

import { useEffect, useRef } from 'react';
import type { ThemeSpec } from '@/config/themes.config';

interface LiveAtmosphereProps {
  theme: ThemeSpec;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  phase: number;
}

export function LiveAtmosphere({ theme }: LiveAtmosphereProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetPointer = useRef({ x: 0.5, y: 0.4 });
  const smoothPointer = useRef({ x: 0.5, y: 0.4 });

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      targetPointer.current = {
        x: e.clientX / Math.max(1, window.innerWidth),
        y: e.clientY / Math.max(1, window.innerHeight),
      };
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Calm themes and reduced-motion users get a still backdrop: nothing drifts behind study work.
    if (reduceMotion || theme.isLight) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const onResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    const particles: Particle[] = Array.from({ length: 44 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.35,
      vy: -(0.25 + Math.random() * 0.75),
      radius: 1.2 + Math.random() * 2.8,
      alpha: 0.15 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
    }));

    let time = 0;

    function draw() {
      if (!ctx) return;
      time += 0.014;

      // Damped cursor inertia (lerp)
      smoothPointer.current.x +=
        (targetPointer.current.x - smoothPointer.current.x) * 0.06;
      smoothPointer.current.y +=
        (targetPointer.current.y - smoothPointer.current.y) * 0.06;

      const cx = smoothPointer.current.x * width;
      const cy = smoothPointer.current.y * height;

      ctx.clearRect(0, 0, width, height);

      // Continuous drifting volumetric aurora light
      const driftX = width * 0.5 + Math.sin(time * 0.7) * (width * 0.14);
      const driftY = height * 0.25 + Math.cos(time * 0.5) * (height * 0.08);
      const aurora = ctx.createRadialGradient(
        driftX * 0.6 + cx * 0.4,
        driftY * 0.7 + cy * 0.3,
        10,
        driftX * 0.6 + cx * 0.4,
        driftY * 0.7 + cy * 0.3,
        Math.max(width, height) * 0.55
      );
      aurora.addColorStop(0, theme.meshPrimary);
      aurora.addColorStop(0.55, theme.meshSecondary);
      aurora.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aurora;
      ctx.fillRect(0, 0, width, height);

      // Theme-calibrated physical light & particle rendering (zero cartoon shapes)
      if (theme.id === 'naruto-sage') {
        for (const p of particles) {
          p.x += Math.sin(time * 1.4 + p.phase) * 0.45;
          p.y += p.vy * 1.15;
          if (p.y < -15) {
            p.y = height + 15;
            p.x = Math.random() * width;
          }
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius * 3.5);
          grad.addColorStop(0, `rgba(251, 146, 60, ${p.alpha})`);
          grad.addColorStop(1, 'rgba(251, 146, 60, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (theme.id === 'cyber-tokyo' || theme.id === 'gta-vice') {
        // Out-of-focus cinematic depth-of-field bokeh discs
        for (const p of particles) {
          p.x += p.vx * 0.6 + Math.sin(time + p.phase) * 0.2;
          p.y += theme.id === 'cyber-tokyo' ? Math.abs(p.vy) * 0.65 : p.vy * 0.35;
          if (p.y < -30) p.y = height + 30;
          if (p.y > height + 30) p.y = -30;
          if (p.x < -30) p.x = width + 30;
          if (p.x > width + 30) p.x = -30;

          const r = p.radius * 6;
          const color =
            p.phase > Math.PI
              ? theme.id === 'gta-vice'
                ? `rgba(244, 63, 94, ${p.alpha * 0.22})`
                : `rgba(168, 85, 247, ${p.alpha * 0.22})`
              : `rgba(34, 211, 238, ${p.alpha * 0.18})`;
          const bokeh = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
          bokeh.addColorStop(0, color);
          bokeh.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = bokeh;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (theme.id === 'blue-lock' || theme.id === 'cricket-arena' || theme.id === 'football-ucl') {
        // Sweeping volumetric stadium / spotlight cones
        const beamAngle = Math.sin(time * 0.45) * 0.12;
        ctx.save();
        ctx.translate(width * 0.2, -40);
        ctx.rotate(beamAngle);
        const beam = ctx.createLinearGradient(0, 0, 0, height * 0.95);
        beam.addColorStop(
          0,
          theme.id === 'football-ucl'
            ? 'rgba(16, 185, 129, 0.11)'
            : 'rgba(56, 189, 248, 0.11)'
        );
        beam.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(-80, 0);
        ctx.lineTo(80, 0);
        ctx.lineTo(360, height);
        ctx.lineTo(-240, height);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (theme.id !== 'zen-monochrome') {
        // Imperial Prestige subtle floating studio light motes
        for (const p of particles) {
          p.x += p.vx * 0.4 + Math.cos(time + p.phase) * 0.12;
          p.y += p.vy * 0.25;
          if (p.y < -10) p.y = height + 10;
          if (p.x < 0) p.x = width;
          if (p.x > width) p.x = 0;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * 0.75, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(226, 232, 240, ${p.alpha * 0.3})`;
          ctx.fill();
        }
      }

      animId = window.requestAnimationFrame(draw);
    }

    draw();

    return () => {
      window.removeEventListener('resize', onResize);
      if (animId) window.cancelAnimationFrame(animId);
    };
  }, [theme.id, theme.isLight, theme.meshPrimary, theme.meshSecondary]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden transition-colors duration-700"
      style={{ backgroundColor: theme.bgBase }}
    >
      {/* Rich multi-stop atmospheric light field */}
      <div
        className="absolute -top-36 left-1/3 h-[560px] w-[900px] -translate-x-1/2 rounded-full blur-[135px] transition-all duration-700"
        style={{ background: theme.meshPrimary }}
      />
      <div
        className="absolute bottom-[-120px] right-[-80px] h-[520px] w-[620px] rounded-full blur-[145px] transition-all duration-700"
        style={{ background: theme.meshSecondary }}
      />
      <div className={`theme-motif motif-${theme.motif} absolute inset-0 opacity-75`} />
      <canvas
        ref={canvasRef}
        data-testid="live-atmosphere-canvas"
        className="absolute inset-0 h-full w-full"
      />
    </div>
  );
}
