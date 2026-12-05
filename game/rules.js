// The rules of Compound Chain, as pure functions: what makes a word count
// and what it is worth. Nothing here touches the page, so the rules can be
// tested on their own: a word is valid only when it is in the word list,
// has not been used, and compounds with the current word on either side.
import { LINKS, WORDS } from "./dictionary.js";

export const GAME_SECONDS = 150; // 2:30 on the clock
export const LINKS_TO_WIN = 12; // forge 12 links to win
export const MAX_LIVES = 3;
export const MAX_HINTS = 3;
export const HINT_COST = 25;
export const LONG_WORD = 6; // a word this long or longer earns a bonus
export const LONG_BONUS = 30;
export const STREAK_BONUS = 25; // every 3rd good link in a row

// The verdict on one typed word. Returns { ok, reason?, compound? }.
// ok is false with a plain-language reason when the word cannot be laid.
export function judgeWord(word, current, used) {
  if (!word) return { ok: false, reason: "Type a word first." };
  if (word.length < 3) return { ok: false, reason: `${word} is too short — words need 3 letters or more.` };
  if (!WORDS.has(word)) return { ok: false, reason: `${word} is not in the word list.` };
  if (used.has(word)) return { ok: false, reason: `${word} is already in your chain.` };
  for (const link of LINKS.get(current) ?? []) {
    if (link.other === word) return { ok: true, compound: link.compound };
  }
  return {
    ok: false,
    reason: `${word} is a real word, but it makes no compound with ${current}. Try a word that joins it — one that goes before or after it to make a real compound word.`,
  };
}

// Points for one good link: 10 per letter, +30 for a long word, +25 on
// every 3rd good link in a row (the streak counts the link being laid).
export function pointsFor(word, streakAfter) {
  let points = word.length * 10;
  if (word.length >= LONG_WORD) points += LONG_BONUS;
  if (streakAfter > 0 && streakAfter % 3 === 0) points += STREAK_BONUS;
  return points;
}
