// feedback.js — judges one guess against the ladder. Every guess gets an
// answer at once: validity, warmth (distance to target), and which letters
// already sit where the target has them ("heat").
import { isOneLetterStep, letterDistance, wordSet } from "./words.js";

/**
 * Evaluate a guess.
 * @returns {{ok:boolean, code:string, message:string, emoji:string,
 *   distance:number, matches:boolean[], warmer:boolean|null}}
 * codes: ok | same | wrong-length | not-a-word | not-one-letter | repeat
 */
export function evaluateGuess(current, guessRaw, target) {
  const guess = guessRaw.trim().toLowerCase();
  const set = wordSet(target.length);
  if (!guess) {
    return fail("empty", "Type a word first.", "✏️", null);
  }
  if (guess.length !== target.length) {
    return fail(
      "wrong-length",
      `That word is ${guess.length} letters — the ladder uses ${target.length}-letter words.`,
      "📏",
      null,
    );
  }
  if (guess === current) {
    return fail("same", `You're already standing on ${current.toUpperCase()} — pick a different rung.`, "🪜", null);
  }
  if (!set.has(guess)) {
    return fail("not-a-word", `${guess.toUpperCase()} isn't in this game's wordbook. Try another word.`, "📖", null);
  }
  if (!isOneLetterStep(current, guess)) {
    const diffs = letterDistance(current, guess);
    return fail(
      "not-one-letter",
      `${guess.toUpperCase()} changes ${diffs} letters from ${current.toUpperCase()} — a rung may change exactly one.`,
      "🔀",
      null,
    );
  }
  const before = letterDistance(current, target);
  const distance = letterDistance(guess, target);
  const warmer = distance < before;
  const matches = guess.split("").map((ch, i) => ch === target[i]);
  if (guess === target) {
    return {
      ok: true, code: "reached", emoji: "🎯",
      message: `TARGET! ${guess.toUpperCase()} completes the ladder.`,
      distance: 0, matches, warmer,
    };
  }
  const heat = matches.filter(Boolean).length;
  const message = warmer
    ? `🔥 Warmer! ${guess.toUpperCase()} is ${distance} letter${distance === 1 ? "" : "s"} away from the target.`
    : distance === before
      ? `↔️ Sideways — ${guess.toUpperCase()} is still ${distance} letters away.`
      : `🧊 Colder — ${guess.toUpperCase()} is now ${distance} letters away.`;
  return {
    ok: true,
    code: warmer ? "warmer" : distance === before ? "sideways" : "colder",
    emoji: warmer ? "🔥" : distance === before ? "↔️" : "🧊",
    message: heat > 0
      ? `${message} ${heat} letter${heat === 1 ? " is" : "s are"} already in the target's place.`
      : message,
    distance,
    matches,
    warmer,
  };
}

function fail(code, message, emoji, distance) {
  return { ok: false, code, message, emoji, distance, matches: [], warmer: null };
}

/** Letters of `word` that already match the target in the same position. */
export function heatMap(word, target) {
  return word.split("").map((ch, i) => ch === target[i]);
}
