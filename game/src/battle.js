// Emberfall Duel battle rules. Pure state transitions, no DOM, so the same
// code drives the browser game and the AI-versus-AI simulation test.
//
// The table has three lanes. Each side fields at most one card per lane.
// A card attacks the enemy card in its lane, or the enemy hero when that
// lane is open. Heroes start at 20 life; first hero to 0 loses.

import { buildDeck, makeRng } from "./deck.js";

export const LANE_COUNT = 3;
export const HERO_LIFE = 20;
export const MAX_MANA = 6;
export const HAND_LIMIT = 7;

export function otherSide(side) {
  return side === "player" ? "king" : "player";
}

export function heroName(side) {
  return side === "player" ? "You" : "Ember King";
}

function freshSide(deck) {
  return {
    heroLife: HERO_LIFE,
    mana: 0,
    maxMana: 0,
    deck,
    hand: [],
    lanes: [null, null, null],
    fatigue: 0,
    cardsPlayed: 0,
  };
}

export function createGame(seed) {
  const rng = makeRng(seed);
  const state = {
    seed,
    rng,
    round: 1,
    activeSide: "player",
    winner: null,
    log: [],
    floaters: [],
    player: freshSide(buildDeck(rng)),
    king: freshSide(buildDeck(rng)),
  };
  drawCards(state, "player", 4);
  drawCards(state, "king", 4);
  startTurn(state, "player", true);
  pushLog(state, "The Ember King waits. Break his three lanes.");
  return state;
}

export function pushLog(state, line) {
  state.log.push(line);
  if (state.log.length > 40) state.log.splice(0, state.log.length - 40);
}

function addFloater(state, side, lane, text, kind) {
  state.floaters.push({ side, lane, text, kind });
}

export function drawCards(state, side, count) {
  const me = state[side];
  for (let i = 0; i < count; i++) {
    if (me.deck.length === 0) {
      me.fatigue += 1;
      damageHero(state, side, me.fatigue, "fatigue");
      pushLog(state, heroName(side) + " has no cards left. Fatigue " + me.fatigue + ".");
      continue;
    }
    const card = me.deck.pop();
    if (me.hand.length < HAND_LIMIT) me.hand.push(card);
  }
}

export function startTurn(state, side, isFirstTurn) {
  const me = state[side];
  state.activeSide = side;
  me.maxMana = Math.min(MAX_MANA, me.maxMana + 1);
  me.mana = me.maxMana;
  for (const card of me.lanes) {
    if (card) {
      card.ready = true;
      card.justPlayed = false;
    }
  }
  if (!isFirstTurn) drawCards(state, side, 1);
}

export function damageHero(state, side, amount, cause) {
  const me = state[side];
  me.heroLife -= amount;
  addFloater(state, side, -1, "-" + amount, cause === "heal" ? "heal" : "damage");
  if (me.heroLife <= 0 && !state.winner) {
    me.heroLife = 0;
    state.winner = otherSide(side);
    pushLog(state, heroName(side) + " falls. " + heroName(state.winner) + " wins the duel.");
  }
}

export function healHero(state, side, amount) {
  const me = state[side];
  const before = me.heroLife;
  me.heroLife = Math.min(HERO_LIFE, me.heroLife + amount);
  if (me.heroLife > before) addFloater(state, side, -1, "+" + (me.heroLife - before), "heal");
}

export function canPlayCard(state, side, handIndex, lane) {
  const me = state[side];
  const card = me.hand[handIndex];
  if (!card || state.winner) return false;
  if (state.activeSide !== side) return false;
  if (lane < 0 || lane >= LANE_COUNT || me.lanes[lane]) return false;
  return card.cost <= me.mana;
}

export function playCard(state, side, handIndex, lane) {
  if (!canPlayCard(state, side, handIndex, lane)) return false;
  const me = state[side];
  const foe = otherSide(side);
  const [card] = me.hand.splice(handIndex, 1);
  me.mana -= card.cost;
  me.cardsPlayed += 1;
  card.ready = false;
  card.justPlayed = true;
  me.lanes[lane] = card;
  pushLog(state, heroName(side) + " plays " + card.name + " (" + card.attack + "/" + card.health + ").");
  applyOnPlayEffect(state, side, card, lane);
  if (!state.winner && state[foe].heroLife <= 0) damageHero(state, foe, 0, "burn");
  return true;
}

function applyOnPlayEffect(state, side, card, lane) {
  const foe = otherSide(side);
  if (card.effect === "burn") {
    damageHero(state, foe, card.amount, "burn");
    pushLog(state, card.name + " burns " + heroName(foe) + " for " + card.amount + ".");
  } else if (card.effect === "heal") {
    healHero(state, side, card.amount);
    pushLog(state, card.name + " heals " + heroName(side) + " for " + card.amount + ".");
  } else if (card.effect === "draw") {
    drawCards(state, side, card.amount);
    pushLog(state, card.name + " draws a card.");
  } else if (card.effect === "buff") {
    const ally = strongestAlly(state, side, lane);
    if (ally) {
      ally.attack += card.amount;
      ally.health += card.amount;
      ally.maxHealth += card.amount;
      addFloater(state, side, state[side].lanes.indexOf(ally), "+" + card.amount + "/+" + card.amount, "buff");
      pushLog(state, card.name + " strengthens " + ally.name + ".");
    }
  }
}

function strongestAlly(state, side, excludeLane) {
  let best = null;
  state[side].lanes.forEach((card, lane) => {
    if (card && lane !== excludeLane && (!best || card.attack > best.attack)) best = card;
  });
  return best;
}

export function canAttack(state, side, lane) {
  const card = state[side].lanes[lane];
  return Boolean(card && card.ready && !state.winner && state.activeSide === side);
}

// One attack: the card strikes its lane. A defending card strikes back.
export function resolveAttack(state, side, lane) {
  if (!canAttack(state, side, lane)) return false;
  const foe = otherSide(side);
  const attacker = state[side].lanes[lane];
  const defender = state[foe].lanes[lane];
  attacker.ready = false;
  if (!defender) {
    damageHero(state, foe, attacker.attack, "attack");
    pushLog(state, attacker.name + " hits " + heroName(foe) + " for " + attacker.attack + ".");
    return true;
  }
  hitCard(state, foe, lane, attacker.attack);
  pushLog(state, attacker.name + " strikes " + defender.name + " for " + attacker.attack + ".");
  if (state[foe].lanes[lane] === defender && defender.health > 0) {
    hitCard(state, side, lane, defender.attack);
  }
  return true;
}

function hitCard(state, side, lane, amount) {
  const card = state[side].lanes[lane];
  if (!card) return;
  if (card.shield && amount > 0) {
    card.shield = false;
    addFloater(state, side, lane, "SHIELD", "shield");
    pushLog(state, card.name + "'s shield eats the hit.");
    return;
  }
  card.health -= amount;
  addFloater(state, side, lane, "-" + amount, "damage");
  if (card.health <= 0) {
    state[side].lanes[lane] = null;
    pushLog(state, card.name + " is destroyed.");
  }
}

export function attackWithAllReady(state, side) {
  let attacks = 0;
  for (let lane = 0; lane < LANE_COUNT; lane++) {
    if (canAttack(state, side, lane) && resolveAttack(state, side, lane)) attacks += 1;
    if (state.winner) break;
  }
  return attacks;
}

export function endTurn(state, side) {
  if (state.winner || state.activeSide !== side) return false;
  if (side === "king") state.round += 1;
  startTurn(state, otherSide(side), false);
  return true;
}

export function scoreLine(state) {
  return {
    round: state.round,
    playerLife: state.player.heroLife,
    kingLife: state.king.heroLife,
    cardsPlayed: state.player.cardsPlayed,
  };
}
