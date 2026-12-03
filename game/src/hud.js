// hud.js — everything the player sees: ladder, tiles, HUD, messages.
import { heatMap } from "./feedback.js";

const $ = (id) => document.getElementById(id);

export function tileRow(word, target, justAdded = false) {
  const row = document.createElement("div");
  row.className = "word-row";
  const heat = target ? heatMap(word, target) : word.split("").map(() => false);
  word.split("").forEach((ch, i) => {
    const tile = document.createElement("span");
    tile.className = "tile" + (heat[i] ? " hot" : "") + (justAdded ? " just-added" : "");
    tile.textContent = ch.toUpperCase();
    row.appendChild(tile);
  });
  return row;
}

function setRow(id, word, target) {
  const el = $(id);
  el.replaceChildren();
  el.appendChild(tileRow(word, target));
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function renderRoundHead(round, roundIndex, totalRounds) {
  $("round-name").textContent = `Round ${roundIndex + 1} · ${round.def.name.split("·")[1].trim()}`;
  $("round-theme").textContent = round.def.theme;
  $("round-par").textContent = `Par ${round.def.par} steps`;
  $("round-moves").textContent = `Moves ${round.moves} / ${round.maxMoves}`;
}

export function renderLadder(round, justAddedWord = null) {
  setRow("target-row", round.def.target, round.def.target);
  setRow("start-row", round.def.start, round.def.target);
  const ladder = $("ladder");
  ladder.replaceChildren();
  // Chain is bottom-to-top; the list renders reversed (newest on top).
  for (const word of round.chain.slice(1)) {
    const li = document.createElement("li");
    const badge = document.createElement("span");
    badge.className = "rung-no";
    badge.textContent = String(round.chain.indexOf(word));
    li.appendChild(badge);
    li.appendChild(tileRow(word, round.def.target, word === justAddedWord));
    const note = document.createElement("span");
    note.className = "rung-note";
    const d = word.split("").filter((ch, i) => ch !== round.def.target[i]).length;
    note.textContent = word === round.def.target
      ? "🎯 target reached"
      : `${d} letter${d === 1 ? "" : "s"} from target`;
    li.appendChild(note);
    ladder.appendChild(li);
  }
  const distance = round.distance;
  const total = round.def.target.length;
  $("distance-text").textContent = distance === 0
    ? "🎯 Target reached!"
    : `${distance} letter${distance === 1 ? "" : "s"} away from the target`;
  $("meter-fill").style.width = `${((total - distance) / total) * 100}%`;
}

export function renderHud(round, totalScore) {
  $("hud-score").textContent = String(totalScore);
  $("hud-streak").textContent = `×${round ? round.streak : 0}`;
  const timeEl = $("hud-time");
  timeEl.textContent = formatTime(round ? round.timeLeft : 0);
  const timerBox = timeEl.closest(".hud-item");
  if (round && round.timeLeft <= 15 && round.status === "playing") timerBox.classList.add("low");
  else timerBox.classList.remove("low");
  if (round) {
    $("score-rungs").textContent = String(round.rungsClimbed);
    $("score-warm").textContent = String(round.warmerCount * 25);
    $("score-streak").textContent = `×${round.bestStreak}`;
    $("round-moves").textContent = `Moves ${round.moves} / ${round.maxMoves}`;
  }
}

export function showFeedback(result, tone = "") {
  const box = $("feedback");
  box.className = `feedback ${tone}`;
  $("feedback-emoji").textContent = result.emoji;
  let text = result.message;
  if (result.streakBonus) text += " Hot streak! +50 bonus.";
  if (result.cleanClimb) text += " Clean climb! +150 bonus.";
  if (result.outOfMoves) text += " Out of moves — the ladder stops here.";
  $("feedback-text").textContent = text;
}

export function setInputLength(len) {
  const input = $("guess-input");
  input.maxLength = len;
  input.placeholder = `${"·".repeat(len)} (${len} LETTERS)`;
}

export function showScreen(name) {
  $("screen-start").classList.toggle("hidden", name !== "start");
  $("screen-play").classList.toggle("hidden", name !== "play");
}
