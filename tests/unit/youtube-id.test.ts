import { describe, expect, it } from 'vitest';
import { extractYoutubeId } from '@/components/room/StudyDock';

describe('extractYoutubeId', () => {
  it('reads ids from the usual YouTube link shapes', () => {
    expect(extractYoutubeId('https://www.youtube.com/watch?v=zuegQmMdy8M')).toBe('zuegQmMdy8M');
    expect(extractYoutubeId('https://youtu.be/zuegQmMdy8M?t=30')).toBe('zuegQmMdy8M');
    expect(extractYoutubeId('https://www.youtube.com/embed/zuegQmMdy8M')).toBe('zuegQmMdy8M');
    expect(extractYoutubeId('https://m.youtube.com/watch?v=zuegQmMdy8M&list=x')).toBe('zuegQmMdy8M');
  });

  it('rejects values that would steer the embed somewhere else', () => {
    // Before: returned "../../redirect?q=https://evil.example", and the iframe loaded youtube.com/redirect.
    expect(extractYoutubeId('https://www.youtube.com/watch?v=../../redirect%3Fq%3Dhttps://evil.example')).toBeNull();
    expect(extractYoutubeId('https://youtube.com.evil.example/watch?v=zuegQmMdy8M')).toBeNull();
    expect(extractYoutubeId('https://notyoutu.be/zuegQmMdy8M')).toBeNull();
    expect(extractYoutubeId('javascript:alert(1)//youtube.com')).toBeNull();
  });
});
