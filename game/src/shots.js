// Deterministic screenshot staging: ?shot=title|battle|win|loss renders a
// real game state built with the same rules, so every screenshot is the
// game's own code mid-duel, never a mock-up.

import { cardByName } from "./deck.js";
import { createGame, pushLog } from "./battle.js";

function place(state, side, lane, name, tweaks) {
  const card = cardByName(name);
  Object.assign(card, tweaks || {});
  card.justPlayed = false;
  state[side].lanes[lane] = card;
  return card;
}

function setHand(state, side, names) {
  state[side].hand = names.map((name) => cardByName(name));
}

// A full table, round 5: three guards against three attackers, both heroes
// already bloodied, a hand with a playable Phoenix, mana crystals lit.
export function stageBattle(seed) {
  const state = createGame(seed);
  state.round = 5;
  state.activeSide = "player";
  state.player.heroLife = 14;
  state.king.heroLife = 9;
  state.player.maxMana = 6;
  state.player.mana = 6;
  state.king.maxMana = 5;
  state.king.mana = 0;
  state.player.cardsPlayed = 7;
  place(state, "king", 0, "Thorn Golem", { health: 4, ready: false });
  place(state, "king", 1, "Magma Brute", { health: 5, maxHealth: 5, ready: false });
  place(state, "king", 2, "Tide Serpent", { health: 2, ready: false });
  place(state, "player", 0, "Ash Wolf", { attack: 4, health: 3, maxHealth: 3, ready: true });
  place(state, "player", 1, "Briar Knight", { ready: true });
  place(state, "player", 2, "Comet Rider", { health: 3, ready: true });
  setHand(state, "player", ["Ash Phoenix", "Mist Oracle", "Sprout Guard", "Star Herald", "Coal Brute"]);
  setHand(state, "king", ["Cinder Imp", "Wave Warden", "Spark Page"]);
  state.log = [
    "Ember King plays Magma Brute (5/4).",
    "Star Herald strengthens Ash Wolf.",
    "Comet Rider strikes Tide Serpent for 5.",
    "Your turn. Three cards are ready to attack.",
  ];
  return state;
}

export function stageWin(seed) {
  const state = stageBattle(seed);
  state.king.heroLife = 0;
  state.player.heroLife = 11;
  state.round = 7;
  state.player.cardsPlayed = 12;
  state.winner = "player";
  pushLog(state, "Ash Phoenix hits Ember King for 6.");
  pushLog(state, "Ember King falls. You win the duel.");
  return state;
}

export function stageLoss(seed) {
  const state = stageBattle(seed);
  state.player.heroLife = 0;
  state.king.heroLife = 6;
  state.round = 8;
  state.player.cardsPlayed = 11;
  state.winner = "king";
  pushLog(state, "Magma Brute hits You for 5.");
  pushLog(state, "You fall. Ember King wins the duel.");
  return state;
}

export function stageShot(name, seed) {
  if (name === "battle") return { screen: "battle", state: stageBattle(seed) };
  if (name === "win") return { screen: "end", state: stageWin(seed) };
  if (name === "loss") return { screen: "end", state: stageLoss(seed) };
  return { screen: "title", state: createGame(seed) };
}
