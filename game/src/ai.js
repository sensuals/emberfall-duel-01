// The Ember King's brain, also used to auto-play both sides in simulation.
// Greedy and readable: spend mana on the biggest affordable card, prefer an
// open lane so the card threatens the hero next turn, then attack with every
// ready card, weakest defending lane first.

import {
  LANE_COUNT,
  attackWithAllReady,
  canAttack,
  canPlayCard,
  endTurn,
  otherSide,
  playCard,
  pushLog,
  resolveAttack,
} from "./battle.js";

export function chooseAiPlays(state, side) {
  const plays = [];
  const me = state[side];
  const foe = state[otherSide(side)];
  let mana = me.mana;
  const hand = me.hand
    .map((card, index) => ({ card, index }))
    .sort((a, b) => b.card.cost - a.card.cost || b.card.attack - a.card.attack);
  const taken = new Set();
  for (const { card, index } of hand) {
    if (card.cost > mana) continue;
    const lane = pickLane(state, side, taken);
    if (lane < 0) break;
    // A buff with no ally on the table is wasted; hold it one turn.
    if (card.effect === "buff" && !me.lanes.some(Boolean) && plays.length === 0) continue;
    plays.push({ handIndex: index, lane, name: card.name });
    taken.add(lane);
    mana -= card.cost;
    void foe;
  }
  return plays;
}

function pickLane(state, side, taken) {
  const me = state[side];
  const foe = state[otherSide(side)];
  let bestLane = -1;
  let bestScore = -Infinity;
  for (let lane = 0; lane < LANE_COUNT; lane++) {
    if (me.lanes[lane] || taken.has(lane)) continue;
    const defender = foe.lanes[lane];
    // Open lane threatens the hero; a weak defender is easy to break.
    const score = defender ? 10 - defender.health - defender.attack : 20;
    if (score > bestScore) {
      bestScore = score;
      bestLane = lane;
    }
  }
  return bestLane;
}

export function chooseAiAttacks(state, side) {
  const foe = state[otherSide(side)];
  const lanes = [];
  for (let lane = 0; lane < LANE_COUNT; lane++) {
    if (canAttack(state, side, lane)) lanes.push(lane);
  }
  // Face damage first, then the frailest guard.
  return lanes.sort((a, b) => {
    const da = foe.lanes[a];
    const db = foe.lanes[b];
    if (!da && db) return -1;
    if (da && !db) return 1;
    if (da && db) return da.health - db.health;
    return a - b;
  });
}

// Plays a full turn for `side` and hands over. Returns what happened so the
// browser can narrate it. The king gets a small edge as rounds pass: from
// round 6 he draws an extra card every third turn, so stalling loses.
export function takeAiTurn(state, side) {
  const events = [];
  if (state.winner || state.activeSide !== side) return events;
  if (side === "king" && state.round >= 6 && state.round % 3 === 0) {
    state.king.hand.push(...state.king.deck.splice(-1));
    pushLog(state, "The Ember King stokes his fire and draws.");
  }
  let guard = 0;
  while (guard++ < 8) {
    const plays = chooseAiPlays(state, side);
    if (plays.length === 0) break;
    // Hand indexes shift after each play, so apply one, then re-choose.
    const play = plays[0];
    if (!canPlayCard(state, side, play.handIndex, play.lane)) break;
    if (playCard(state, side, play.handIndex, play.lane)) events.push("play:" + play.name);
    if (state.winner) return events;
  }
  for (const lane of chooseAiAttacks(state, side)) {
    if (resolveAttack(state, side, lane)) events.push("attack:" + lane);
    if (state.winner) return events;
  }
  endTurn(state, side);
  events.push("end");
  return events;
}

// One greedy turn for simulation, attacks included, no king bonus.
export function autoPlayTurn(state, side) {
  if (state.winner || state.activeSide !== side) return;
  let guard = 0;
  while (guard++ < 8) {
    const plays = chooseAiPlays(state, side);
    if (plays.length === 0) break;
    const play = plays[0];
    if (!playCard(state, side, play.handIndex, play.lane)) break;
    if (state.winner) return;
  }
  attackWithAllReady(state, side);
  if (!state.winner) endTurn(state, side);
}
