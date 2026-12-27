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

// A blocked message disqualifies the student, so ordinary study chat must pass.
describe('local chat filter: ordinary messages pass', () => {
  it.each([
    // "sht" appears once the spaces are removed
    "Let's finish the DBMS unit tonight",
    'Push the code to GitHub',
    'I have an English test tomorrow',
    'Refresh the page and use a hash table',
    // "nude" and "kys" across word edges or inside a longer word
    'Can u debug this?',
    'Solve the skyscraper problem',
    // banned words hiding inside longer words and names
    'Draw the trapezoid',
    'Grape juice break?',
    'Therapeutic drug design',
    'Add a flame retardant',
    'Case study: the Fukushima reactor',
    'Ask Kshitij for the notes',
    'Harshit and Rakshit joined table 3',
  ])('allows %j', (message) => {
    expect(classifyTextLocally(message).flagged).toBe(false);
  });
});
