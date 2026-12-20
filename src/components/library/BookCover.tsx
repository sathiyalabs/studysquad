import { KIND_SINGULAR, type LibraryResource } from '@/config/library-catalog';
import { KIND_SPINE } from './ResourceCard';

/**
 * A typeset cover for a library item. The title and author are real text, never painted into
 * an image, so they stay sharp and readable at any size. Colour follows the kind of item.
 */
export function BookCover({ resource, className = '' }: { resource: LibraryResource; className?: string }) {
  const bg = KIND_SPINE[resource.kind];
  const light = resource.kind === 'practice';
  const fg = light ? '#121a33' : '#ffffff';
  return (
    <div
      aria-hidden="true"
      className={`relative flex aspect-[2/3] flex-col [container-type:inline-size] overflow-hidden rounded-r-lg rounded-l-sm shadow-[inset_6px_0_0_rgba(0,0,0,0.18),0_18px_40px_-20px_rgba(18,26,51,0.6)] ${className}`}
      style={{ background: bg, color: fg }}
    >
      <svg className="block h-3 w-full shrink-0" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <pattern id={`cover-${resource.id}`} width="14" height="12" patternUnits="userSpaceOnUse">
            <path d="M7 2 L11 6 L7 10 L3 6 Z" fill={light ? '#121a33' : '#e8a831'} opacity="0.85" />
          </pattern>
        </defs>
        <rect width="100%" height="12" fill={`url(#cover-${resource.id})`} />
      </svg>
      <div className="flex flex-1 flex-col justify-between p-[9cqw] pl-[11cqw]">
        <p
          lang="en"
          className={`font-display font-semibold leading-tight hyphens-auto [overflow-wrap:break-word] ${
            resource.title.length > 28 ? 'text-[9.5cqw]' : 'text-[11.5cqw]'
          }`}
        >
          {resource.title}
        </p>
        <div>
          <p className="text-[8cqw] leading-snug opacity-85">{resource.authors[0]}</p>
          <p className="mt-2 text-[7.5cqw] font-semibold opacity-80">{KIND_SINGULAR[resource.kind]}</p>
        </div>
      </div>
    </div>
  );
}
