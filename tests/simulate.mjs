// AI-versus-AI simulation: 300 full duels through the browser's own battle
// rules. Every game must end with a winner, in a sane number of rounds,
// with hero life never below zero and mana never overspent.

import { createGame } from "../game/src/battle.js";
import { autoPlayTurn } from "../game/src/ai.js";

let playerWins = 0;
let kingWins = 0;
let totalRounds = 0;
let longest = 0;

for (let seed = 1; seed <= 300; seed++) {
  const state = createGame(seed * 7919);
  let turns = 0;
  while (!state.winner && turns < 400) {
    const side = state.activeSide;
    if (state[side].mana < 0) throw new Error("negative mana, seed " + seed);
    autoPlayTurn(state, side);
    turns += 1;
  }
  if (!state.winner) throw new Error("game never ended, seed " + seed);
  if (state.player.heroLife < 0 || state.king.heroLife < 0) {
    throw new Error("hero life below zero, seed " + seed);
  }
  if (state.winner === "player") playerWins += 1;
  else kingWins += 1;
  totalRounds += state.round;
  longest = Math.max(longest, state.round);
}

console.log(
  "300 games: player " + playerWins + " wins, king " + kingWins +
    " wins, average " + (totalRounds / 300).toFixed(1) + " rounds, longest " + longest,
);
if (playerWins === 0 || kingWins === 0) throw new Error("one side never wins: balance is broken");
console.log("ALL PASS");
