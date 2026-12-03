// main.js — Word Ladder Relay: screens, input, clock, rounds, demo/shot modes.
import { ROUNDS, WORD_SET_4, WORD_SET_5 } from "./words.js";
import { Round } from "./round.js";
import { renderHud, renderLadder, renderRoundHead, setInputLength, showFeedback, showScreen } from "./hud.js";
import { isMuted, setMuted, sfx } from "./audio.js";

const $ = (id) => document.getElementById(id);
const TOTAL_ROUNDS = ROUNDS.length;

const game = {
  roundIndex: 0,
  round: null,
  totalScore: 0,
  roundsWon: 0,
  timerId: null,
  over: false,
};

function fmt(n) {
  return String(n);
}

function startTimer() {
  stopTimer();
  game.timerId = setInterval(() => {
    if (!game.round || game.round.status !== "playing") return;
    game.round.tick();
    if (game.round.timeLeft === 10 || game.round.timeLeft <= 5) sfx.tick();
    renderHud(game.round, game.totalScore + game.round.score);
    if (game.round.status === "lost") endRound(false, "⏱️ Time's up!");
  }, 1000);
}

function stopTimer() {
  if (game.timerId) clearInterval(game.timerId);
  game.timerId = null;
}

function beginRound(index) {
  game.roundIndex = index;
  game.round = new Round(ROUNDS[index], index);
  game.over = false;
  showScreen("play");
  $("overlay-round").classList.add("hidden");
  $("overlay-game").classList.add("hidden");
  renderRoundHead(game.round, index, TOTAL_ROUNDS);
  renderLadder(game.round);
  renderHud(game.round, game.totalScore);
  setInputLength(ROUNDS[index].target.length);
  showFeedback({
    emoji: "🧗",
    message: `Climb from ${ROUNDS[index].start.toUpperCase()} to ${ROUNDS[index].target.toUpperCase()} — one letter per step.`,
  });
  const input = $("guess-input");
  input.value = "";
  input.disabled = false;
  $("btn-submit").disabled = false;
  startTimer();
  input.focus();
}

function endRound(won, headline) {
  stopTimer();
  const round = game.round;
  game.totalScore += round.score;
  if (won) game.roundsWon++;
  renderHud(round, game.totalScore);
  const isLast = game.roundIndex === TOTAL_ROUNDS - 1;
  $("round-end-emoji").textContent = won ? "🏆" : "🧗";
  $("round-end-title").textContent = won ? "Round complete!" : "Round over";
  $("round-end-line").textContent = won
    ? `${headline} You climbed ${round.def.start.toUpperCase()} → ${round.def.target.toUpperCase()} in ${round.moves} move${round.moves === 1 ? "" : "s"} (par ${round.def.par}).`
    : `${headline} The ladder stopped at ${round.current.toUpperCase()} — ${round.distance} letter${round.distance === 1 ? "" : "s"} short of ${round.def.target.toUpperCase()}.`;
  $("round-end-score").textContent = fmt(round.score);
  $("round-end-total").textContent = fmt(game.totalScore);
  $("round-end-detail").textContent = won
    ? `Rungs ${round.rungsClimbed} · warmer steps ${round.warmerCount} · best streak ×${round.bestStreak} · hints ${round.hintsUsed}`
    : `You keep the ${round.score} points earned on this ladder.`;
  $("btn-next-round").textContent = isLast ? "See final score →" : "Next round →";
  if (won) sfx.win(); else sfx.lose();
  $("overlay-round").classList.remove("hidden");
}

function endGame() {
  game.over = true;
  $("overlay-round").classList.add("hidden");
  $("game-end-line").textContent = game.roundsWon === TOTAL_ROUNDS
    ? "A perfect relay — every ladder climbed to the top!"
    : game.roundsWon > 0
      ? `You topped ${game.roundsWon} of ${TOTAL_ROUNDS} ladders. The relay remembers the climbs, not the falls.`
      : "No ladder topped this time — the rungs are still warm. Go again!";
  $("game-end-score").textContent = fmt(game.totalScore);
  $("game-end-won").textContent = `${game.roundsWon} / ${TOTAL_ROUNDS}`;
  $("game-end-detail").textContent = `Wordbook: ${WORD_SET_4.size} four-letter words · ${WORD_SET_5.size} five-letter words. Tip: follow the gold letters — they already sit where the target has them.`;
  $("overlay-game").classList.remove("hidden");
}

function submitGuess(raw) {
  const round = game.round;
  if (!round || round.status !== "playing") return null;
  const result = round.submitGuess(raw);
  const justAdded = result.ok ? round.current : null;
  renderLadder(round, justAdded);
  renderHud(round, game.totalScore + round.score);
  if (!result.ok) {
    showFeedback(result, "bad");
    sfx.bad();
  } else if (result.code === "reached") {
    showFeedback(result, "win");
    endRound(true, "🎯 Target reached!");
  } else if (result.warmer) {
    showFeedback(result, "warm");
    sfx.warmer();
  } else if (result.code === "sideways") {
    showFeedback(result, "");
    sfx.step();
  } else {
    showFeedback(result, "cold");
    sfx.colder();
  }
  if (round.status === "lost" && result.ok) {
    endRound(false, result.outOfMoves ? "🧗 Out of moves!" : "⏱️ Time's up!");
  }
  $("guess-input").value = "";
  $("guess-input").focus();
  return result;
}

function buildKeyboard() {
  const rows = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];
  const kb = $("keyboard");
  kb.replaceChildren();
  rows.forEach((row, ri) => {
    const div = document.createElement("div");
    div.className = "kb-row";
    if (ri === 2) {
      const enter = document.createElement("button");
      enter.type = "button";
      enter.className = "key wide";
      enter.textContent = "⏎ Enter";
      enter.addEventListener("click", () => $("guess-form").requestSubmit());
      div.appendChild(enter);
    }
    for (const ch of row) {
      const key = document.createElement("button");
      key.type = "button";
      key.className = "key";
      key.textContent = ch;
      key.addEventListener("click", () => {
        const input = $("guess-input");
        if (input.value.length < input.maxLength) input.value += ch.toLowerCase();
        input.focus();
      });
      div.appendChild(key);
    }
    if (ri === 2) {
      const del = document.createElement("button");
      del.type = "button";
      del.className = "key wide";
      del.textContent = "⌫ Del";
      del.addEventListener("click", () => {
        const input = $("guess-input");
        input.value = input.value.slice(0, -1);
        input.focus();
      });
      div.appendChild(del);
    }
    kb.appendChild(div);
  });
}

function wire() {
  $("btn-start").addEventListener("click", () => {
    game.totalScore = 0;
    game.roundsWon = 0;
    beginRound(0);
  });
  $("btn-howto").addEventListener("click", () => {
    stopTimer();
    showScreen("start");
    $("overlay-round").classList.add("hidden");
    $("overlay-game").classList.add("hidden");
  });
  $("btn-sound").addEventListener("click", (e) => {
    setMuted(!isMuted());
    e.currentTarget.textContent = isMuted() ? "🔇" : "🔊";
  });
  $("guess-form").addEventListener("submit", (e) => {
    e.preventDefault();
    submitGuess($("guess-input").value);
  });
  $("btn-hint").addEventListener("click", () => {
    const round = game.round;
    if (!round || round.status !== "playing") return;
    const next = round.hint();
    if (!next) return;
    sfx.hint();
    renderLadder(round);
    renderHud(round, game.totalScore + round.score);
    showFeedback({
      emoji: "💡",
      message: `Hint (−50): the shortest path continues with ${next.toUpperCase()}. Type it to climb.`,
    });
    $("guess-input").value = next;
    $("guess-input").focus();
  });
  $("btn-restart-round").addEventListener("click", () => {
    if (game.round) beginRound(game.roundIndex);
  });
  $("btn-next-round").addEventListener("click", () => {
    if (game.roundIndex === TOTAL_ROUNDS - 1) endGame();
    else beginRound(game.roundIndex + 1);
  });
  $("btn-play-again").addEventListener("click", () => {
    game.totalScore = 0;
    game.roundsWon = 0;
    beginRound(0);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !$("screen-start").classList.contains("hidden")) {
      $("btn-start").click();
      return;
    }
    if ($("screen-play").classList.contains("hidden")) return;
    if (e.target === $("guess-input")) return;
    const k = e.key.toLowerCase();
    if (k === "h") $("btn-hint").click();
    if (k === "r") $("btn-restart-round").click();
  });
  buildKeyboard();
  $("foot-words").textContent = `Wordbook: ${WORD_SET_4.size} four-letter · ${WORD_SET_5.size} five-letter words`;
}

// ---- Demo / screenshot modes: the game sets up its own rich state. ----
// ?demo=1 or ?shot=play   — round 2 in progress, two rungs climbed.
// ?shot=start             — the how-to-play screen.
// ?shot=feedback          — round 1, a guess just answered (warmer).
// ?shot=end               — round 1 finished, score overlay up.
function applyShotMode() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get("shot") || (params.get("demo") === "1" ? "play" : null);
  if (!shot) return;
  if (shot === "start") {
    showScreen("start");
    return;
  }
  if (shot === "play" || shot === "feedback") {
    const roundIdx = shot === "play" ? 1 : 0;
    beginRound(roundIdx);
    stopTimer(); // freeze the clock for a clean screenshot
    const path = shot === "play" ? ["plane", "place"] : ["hold"];
    for (const word of path) submitGuess(word);
    stopTimer();
    if (shot === "play") {
      $("guess-input").value = "peace";
      showFeedback({
        emoji: "🔥",
        message: "🔥 Warmer! PLACE is 3 letters away from the target. 2 letters are already in the target's place.",
      }, "warm");
    }
    return;
  }
  if (shot === "end") {
    beginRound(0);
    stopTimer();
    for (const word of ["hold", "held", "head", "heat"]) submitGuess(word);
    stopTimer();
    return;
  }
}

wire();
applyShotMode();

// Test hook: the headless play-test drives the game through this.
window.__game = {
  game,
  beginRound,
  submitGuess,
  endGame,
  state() {
    return {
      screen: $("screen-play").classList.contains("hidden") ? "start" : "play",
      roundIndex: game.roundIndex,
      current: game.round ? game.round.current : null,
      status: game.round ? game.round.status : null,
      chain: game.round ? [...game.round.chain] : [],
      // During a round the total is previous rounds + this round's score;
      // once the round ends, endRound has already folded it into totalScore.
      score: game.totalScore + (game.round && game.round.status === "playing" ? game.round.score : 0),
      timeLeft: game.round ? game.round.timeLeft : null,
      roundOverlay: !$("overlay-round").classList.contains("hidden"),
      gameOverlay: !$("overlay-game").classList.contains("hidden"),
    };
  },
};
