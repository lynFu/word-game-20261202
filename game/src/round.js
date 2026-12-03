// round.js — one round of the relay: state, clock, scoring, hints.
// Scoring: +100 per rung climbed, +25 per warmer step, +50 Hot Streak bonus
// at 3 warmer steps in a row, +150 Clean Climb if the ladder is finished in
// exactly par steps, +2 per second left on the clock. A hint costs 50.
import { letterDistance, wordSet } from "./words.js";
import { evaluateGuess } from "./feedback.js";

export const RUNG_POINTS = 100;
export const WARMER_POINTS = 25;
export const STREAK_BONUS = 50;
export const CLEAN_CLIMB_BONUS = 150;
export const HINT_COST = 50;

export class Round {
  constructor(def, index) {
    this.def = def;
    this.index = index;
    this.current = def.start;
    this.chain = [def.start]; // words climbed, bottom to top
    this.moves = 0;
    this.maxMoves = def.par + 6;
    this.timeLeft = def.seconds;
    this.score = 0;
    this.warmerCount = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.hintsUsed = 0;
    this.status = "playing"; // playing | won | lost
    this.lastResult = null;
    this.cleanClimb = true; // stays true only while every step is warmer
    this.streakBonusPaid = false;
  }

  get distance() {
    return letterDistance(this.current, this.def.target);
  }

  get rungsClimbed() {
    return this.chain.length - 1;
  }

  submitGuess(raw) {
    if (this.status !== "playing") {
      return { ok: false, code: "over", message: "This round is over.", emoji: "🏁", distance: this.distance, matches: [], warmer: null };
    }
    const result = evaluateGuess(this.current, raw, this.def.target);
    this.lastResult = result;
    if (!result.ok) return result;
    this.moves++;
    this.current = raw.trim().toLowerCase();
    this.chain.push(this.current);
    this.score += RUNG_POINTS;
    if (result.warmer) {
      this.score += WARMER_POINTS;
      this.warmerCount++;
      this.streak++;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      if (this.streak === 3 && !this.streakBonusPaid) {
        this.score += STREAK_BONUS;
        this.streakBonusPaid = true;
        result.streakBonus = true;
      }
    } else {
      this.cleanClimb = false;
      this.streak = 0;
    }
    if (this.current === this.def.target) {
      this.status = "won";
      this.score += this.timeLeft * 2;
      if (this.moves === this.def.par && this.cleanClimb) {
        this.score += CLEAN_CLIMB_BONUS;
        result.cleanClimb = true;
      }
    } else if (this.moves >= this.maxMoves) {
      this.status = "lost";
      result.outOfMoves = true;
    }
    return result;
  }

  /** Reveal the next rung on a shortest path from the current word. */
  hint() {
    if (this.status !== "playing") return null;
    const next = shortestNext(this.current, this.def.target, wordSet(this.def.target.length));
    if (!next) return null;
    this.hintsUsed++;
    this.score = Math.max(0, this.score - HINT_COST);
    return next;
  }

  tick() {
    if (this.status !== "playing") return;
    this.timeLeft--;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.status = "lost";
    }
  }
}

/** First step of a shortest path from `from` to `to` (BFS), or null. */
export function shortestNext(from, to, set) {
  if (from === to) return null;
  const prev = new Map([[from, null]]);
  const queue = [from];
  while (queue.length > 0) {
    const word = queue.shift();
    if (word === to) break;
    for (const cand of set) {
      if (!prev.has(cand) && letterDistance(word, cand) === 1) {
        prev.set(cand, word);
        queue.push(cand);
      }
    }
  }
  if (!prev.has(to)) return null;
  let step = to;
  while (prev.get(step) !== from) step = prev.get(step);
  return step;
}
