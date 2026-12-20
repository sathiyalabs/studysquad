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
        className="flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-xl border border-white/15 bg-[#1c2747] p-6 text-center text-white"
        role="alert"
      >
        <AlertTriangle className="h-7 w-7 text-brand" aria-hidden="true" />
        <p className="site-title text-[1.3rem] text-white">The film couldn’t load here.</p>
        <p className="max-w-md text-[0.98rem] leading-7 text-white/75">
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
    <div className="overflow-hidden rounded-xl border border-white/15 bg-black shadow-[0_40px_90px_-30px_rgba(0,0,0,0.8)]">
      <video
        className="block aspect-video h-auto w-full bg-black"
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
