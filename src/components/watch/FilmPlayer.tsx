'use client';

import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';

interface Props {
  src: string;
  poster: string;
  width: number;
  height: number;
  title: string;
}

/** The approved launch film, played as-is from its file. */
export function FilmPlayer({ src, poster, width, height, title }: Props) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className="flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-[20px] border border-line bg-card p-6 text-center"
        role="alert"
      >
        <AlertTriangle className="h-7 w-7 text-brand-ink" aria-hidden="true" />
        <p className="text-lg font-semibold text-ink">The film couldn’t load here.</p>
        <p className="max-w-md text-sm leading-6 text-muted">
          Check your connection and try again, or open the video file directly.
        </p>
        <div className="mt-2 flex flex-wrap justify-center gap-3">
          <button type="button" className="site-btn site-btn-primary" onClick={() => setFailed(false)}>
            Try again
          </button>
          <a href={src} className="site-btn site-btn-secondary">
            Open the video file
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[20px] border border-line bg-ink shadow-[0_30px_80px_rgba(20,20,20,0.18)]">
      <video
        className="block aspect-video h-auto w-full bg-ink"
        controls
        playsInline
        preload="metadata"
        poster={poster}
        width={width}
        height={height}
        aria-label={title}
        onError={() => setFailed(true)}
      >
        <source src={src} type="video/mp4" onError={() => setFailed(true)} />
        Your browser can’t play this video. <a href={src}>Download the film</a> instead.
      </video>
    </div>
  );
}
