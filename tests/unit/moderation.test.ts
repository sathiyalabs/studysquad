import { describe, expect, it } from 'vitest';
import { classifyTextLocally } from '@/lib/ai-moderation';

describe('local chat filter: abuse stays blocked', () => {
  it.each([
    'fucking exams',
    'you are a fuckin idiot',
    'motherfucker',
    'mother fucker',
    'bullshit',
    'this is shit!',
    'shit...now what',
    'this_is_shit',
    'you b!tch',
    'sh1t',
    'shiiit',
    'f.u.c.k',
    'k.y.s',
    'kys!!',
    'a s s h o l e',
    'what a f u c k',
    'bitches',
    'you sluts',
    'go kill   yourself',
    'killyourself',
    'fcking deadline',
    'fuking hell',
    'motherfuker',
    'you dickheads',
    'stop shitting on my code',
    'shithead',
    'retards',
    'what a s h i t show',
    'stop bullshitting',
    'dumbshit',
    'shitfaced',
    'slutty',
    'check pornhub',
  ])('blocks %j', (message) => {
    expect(classifyTextLocally(message).flagged).toBe(true);
  });
});
