// Emberfall Duel entry point: screens, mouse and keyboard input, and the
// turn loop. Click a hand card then a lane to play it; click a ready card
// on the table (or press Space) to attack; Enter ends the turn and the
// Ember King answers.

import { attackWithAllReady, canPlayCard, createGame, endTurn, playCard, resolveAttack } from "./battle.js";
import { takeAiTurn } from "./ai.js";
import {
  isMuted,
  playCardSound,
  playDrawSound,
  playEndTurnSound,
  playHealSound,
  playHitSound,
  playLoseSound,
  playWinSound,
  setMuted,
} from "./audio.js";
import { renderEnd, renderFloaters, renderHand, renderSidebar, renderTable, renderTitle } from "./render.js";
import { stageShot } from "./shots.js";

const stage = document.getElementById("stage");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || Date.now() % 100000);

let screen = "title";
let state = createGame(seed);
let selectedHand = -1;
let kingActing = false;

if (params.get("shot")) {
  const staged = stageShot(params.get("shot"), seed);
  screen = staged.screen;
  state = staged.state;
}

function canAct() {
  return screen === "battle" && !state.winner && state.activeSide === "player" && !kingActing;
}

function render() {
  const ui = { selectedHand, muted: isMuted(), canAct: canAct() };
  if (screen === "title") {
    stage.innerHTML = renderTitle();
  } else {
    stage.innerHTML =
      renderSidebar(state, ui) +
      '<main class="table">' +
      renderTable(state, ui) +
      renderHand(state, ui) +
      "</main>" +
      renderFloaters(state) +
      (screen === "end" ? renderEnd(state) : "");
  }
  bindButtons();
}

function bindButtons() {
  const on = (id, fn) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("click", fn);
  };
  on("start", () => startDuel());
  on("again", () => startDuel());
  on("restart", () => startDuel());
  on("attack-all", () => playerAttackAll());
  on("end-turn", () => playerEndTurn());
  on("mute", () => {
    setMuted(!isMuted());
    render();
  });
}

function startDuel() {
  state = createGame((Date.now() % 90000) + 11);
  screen = "battle";
  selectedHand = -1;
  kingActing = false;
  playDrawSound();
  render();
}

function afterAction(sound) {
  if (sound) sound();
  if (state.winner) {
    screen = "end";
    if (state.winner === "player") playWinSound();
    else playLoseSound();
  }
  render();
  state.floaters = [];
}

function playerPlay(handIndex, lane) {
  if (!canAct() || !canPlayCard(state, "player", handIndex, lane)) return;
  const effect = state.player.hand[handIndex].effect;
  if (playCard(state, "player", handIndex, lane)) {
    selectedHand = -1;
    afterAction(effect === "heal" ? playHealSound : playCardSound);
  }
}

function playerAttack(lane) {
  if (!canAct()) return;
  if (resolveAttack(state, "player", lane)) afterAction(playHitSound);
}

function playerAttackAll() {
  if (!canAct()) return;
  if (attackWithAllReady(state, "player") > 0) afterAction(playHitSound);
}

function playerEndTurn() {
  if (!canAct()) return;
  selectedHand = -1;
  endTurn(state, "player");
  playEndTurnSound();
  kingActing = true;
  render();
  state.floaters = [];
  setTimeout(() => {
    takeAiTurn(state, "king");
    kingActing = false;
    afterAction(playHitSound);
  }, 650);
}

stage.addEventListener("click", (event) => {
  const handEl = event.target.closest("[data-hand]");
  const laneEl = event.target.closest(".lane-empty[data-lane]");
  const myEl = event.target.closest("[data-my-lane]");
  if (handEl && canAct()) {
    const index = Number(handEl.dataset.hand);
    selectedHand = selectedHand === index ? -1 : index;
    playDrawSound();
    render();
  } else if (laneEl && selectedHand >= 0) {
    playerPlay(selectedHand, Number(laneEl.dataset.lane));
  } else if (myEl) {
    playerAttack(Number(myEl.dataset.myLane));
  }
});

document.addEventListener("keydown", (event) => {
  if (screen === "title" && (event.key === "Enter" || event.key === " ")) {
    startDuel();
    return;
  }
  if (screen === "end" && event.key === "Enter") {
    startDuel();
    return;
  }
  if (!canAct()) return;
  const key = event.key.toLowerCase();
  if (key >= "1" && key <= "5") {
    const index = Number(key) - 1;
    if (index < state.player.hand.length) {
      selectedHand = selectedHand === index ? -1 : index;
      render();
    }
  } else if (key === "q" || key === "w" || key === "e") {
    const lane = "qwe".indexOf(key);
    if (selectedHand >= 0) playerPlay(selectedHand, lane);
    else playerAttack(lane);
  } else if (key === " ") {
    event.preventDefault();
    playerAttackAll();
  } else if (key === "enter") {
    playerEndTurn();
  }
});

// Scale the fixed 1280x480 stage to fit the window, letterboxed.
function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 480);
  stage.style.transform = "translate(-50%, -50%) scale(" + scale + ")";
}
window.addEventListener("resize", fitStage);
fitStage();
render();
