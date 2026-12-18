// Emberfall Duel rendering: the whole 1280x480 stage is rebuilt from state
// on every change. Cards are DOM with inline SVG art per suit, big cost,
// attack and health numbers, and a one-line effect a player reads at a glance.

import { SUITS } from "./deck.js";
import { heroName, scoreLine } from "./battle.js";

export function suitArt(suit, big) {
  const c = SUITS[suit].color;
  const d = SUITS[suit].dark;
  const shapes = {
    ember:
      '<path d="M50 6 C62 26 78 34 78 56 C78 76 65 90 50 90 C35 90 22 76 22 56 C22 40 34 30 40 16 C44 26 48 30 52 34 C50 24 49 14 50 6Z" fill="' + c + '"/>' +
      '<path d="M50 44 C57 54 64 58 64 68 C64 79 58 86 50 86 C42 86 36 79 36 68 C36 58 44 53 50 44Z" fill="#ffe08a"/>',
    tide:
      '<path d="M8 62 C24 44 38 80 54 62 C70 44 82 74 94 60 L94 92 L8 92Z" fill="' + c + '"/>' +
      '<path d="M50 6 C60 22 70 32 70 46 C70 58 61 66 50 66 C39 66 30 58 30 46 C30 32 40 22 50 6Z" fill="' + c + '" opacity="0.85"/>' +
      '<circle cx="43" cy="46" r="5" fill="#e8fbff"/>',
    thorn:
      '<path d="M50 92 L50 34" stroke="' + c + '" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M50 58 C34 58 22 46 20 28 C38 30 50 40 50 58Z" fill="' + c + '"/>' +
      '<path d="M50 44 C66 44 78 32 80 14 C62 16 50 26 50 44Z" fill="' + c + '" opacity="0.8"/>' +
      '<path d="M50 34 L42 18 L50 24 L58 12 L56 30Z" fill="#ffe08a"/>',
    star:
      '<path d="M50 4 L60 38 L96 38 L67 59 L78 94 L50 72 L22 94 L33 59 L4 38 L40 38Z" fill="' + c + '"/>' +
      '<circle cx="50" cy="50" r="10" fill="#fff6cf"/>',
  };
  return (
    '<svg class="art' + (big ? " art-big" : "") + '" viewBox="0 0 100 100" aria-hidden="true">' +
    '<rect x="2" y="2" width="96" height="96" rx="12" fill="' + d + '"/>' +
    shapes[suit] +
    "</svg>"
  );
}

export function cardHtml(card, options) {
  const opts = options || {};
  const suit = SUITS[card.suit];
  const classes = ["card", "suit-" + card.suit];
  if (opts.selected) classes.push("selected");
  if (opts.playable) classes.push("playable");
  if (opts.ready) classes.push("ready");
  if (opts.small) classes.push("card-small");
  if (card.justPlayed) classes.push("just-played");
  const hurt = card.health < card.maxHealth ? " hurt" : "";
  const shield = card.shield ? '<span class="shield-badge" title="Shield">⛨</span>' : "";
  const attrs = opts.attrs || "";
  return (
    '<div class="' + classes.join(" ") + '" ' + attrs + ' style="--suit:' + suit.color + '">' +
    '<span class="cost" title="Mana cost">' + card.cost + "</span>" +
    shield +
    '<div class="card-name">' + card.name + "</div>" +
    suitArt(card.suit, false) +
    '<div class="card-text">' + suit.icon + " " + card.text + "</div>" +
    '<span class="stat attack" title="Attack">⚔ ' + card.attack + "</span>" +
    '<span class="stat health' + hurt + '" title="Health">♥ ' + card.health + "</span>" +
    "</div>"
  );
}

export function emptyLaneHtml(side, lane, targetable) {
  const label = side === "player" ? "Lane " + "QWE"[lane] : "Guard lane";
  return (
    '<div class="lane-empty' + (targetable ? " targetable" : "") + '" data-lane="' + lane + '">' +
    '<span class="lane-ring"></span><span class="lane-label">' + label + "</span></div>"
  );
}

export function heroHtml(state, side) {
  const me = state[side];
  const isKing = side === "king";
  const face = isKing ? "♛" : "⚜";
  const mana = isKing
    ? '<div class="hero-sub">Hand ' + me.hand.length + " · Deck " + me.deck.length + "</div>"
    : manaCrystalsHtml(me);
  return (
    '<div class="hero ' + side + '">' +
    '<div class="hero-face">' + face + "</div>" +
    '<div class="hero-info"><div class="hero-name">' + heroName(side) + "</div>" + mana + "</div>" +
    '<div class="life-orb" title="Life">♥ ' + me.heroLife + "</div>" +
    "</div>"
  );
}

export function manaCrystalsHtml(me) {
  let crystals = "";
  for (let i = 0; i < 6; i++) {
    crystals += '<span class="crystal' + (i < me.mana ? " full" : "") + '">◆</span>';
  }
  return '<div class="mana" title="Mana">' + crystals + "<span>" + me.mana + "/" + me.maxMana + "</span></div>";
}

export function renderTable(state, ui) {
  let lanes = "";
  for (let lane = 0; lane < 3; lane++) {
    const foeCard = state.king.lanes[lane];
    const myCard = state.player.lanes[lane];
    lanes +=
      '<div class="lane-column">' +
      (foeCard
        ? cardHtml(foeCard, { small: true, attrs: 'data-foe-lane="' + lane + '"' })
        : emptyLaneHtml("king", lane, false)) +
      '<div class="lane-vs">⚔</div>' +
      (myCard
        ? cardHtml(myCard, {
            small: true,
            ready: myCard.ready && state.activeSide === "player",
            attrs: 'data-my-lane="' + lane + '" title="' + (myCard.ready ? "Click to attack" : "Ready next turn") + '"',
          })
        : emptyLaneHtml("player", lane, ui.selectedHand >= 0)) +
      "</div>";
  }
  return '<div class="lanes">' + lanes + "</div>";
}

export function renderHand(state, ui) {
  const cards = state.player.hand
    .map((card, index) => {
      const playable = state.activeSide === "player" && !state.winner && card.cost <= state.player.mana;
      return cardHtml(card, {
        selected: ui.selectedHand === index,
        playable,
        attrs: 'data-hand="' + index + '" title="Play ' + card.name + " (" + (index + 1) + ')"',
      });
    })
    .join("");
  return '<div class="hand">' + cards + "</div>";
}

export function renderLog(state) {
  const lines = state.log.slice(-5);
  return '<div class="log">' + lines.map((l) => "<div>" + l + "</div>").join("") + "</div>";
}

export function renderFloaters(state) {
  return state.floaters
    .map((f) => {
      const left = f.lane < 0 ? (f.side === "king" ? 118 : 118) : 470 + f.lane * 220;
      const top = f.lane < 0 ? (f.side === "king" ? 58 : 330) : f.side === "king" ? 92 : 252;
      return '<div class="floater ' + f.kind + '" style="left:' + left + "px;top:" + top + 'px">' + f.text + "</div>";
    })
    .join("");
}

export function renderSidebar(state, ui) {
  const score = scoreLine(state);
  const turn =
    state.winner
      ? "Duel over"
      : state.activeSide === "player"
        ? "Your turn · Round " + score.round
        : "Ember King acts…";
  return (
    '<aside class="sidebar">' +
    '<div class="brand">EMBERFALL<span>DUEL</span></div>' +
    heroHtml(state, "king") +
    '<div class="turn-banner">' + turn + "</div>" +
    heroHtml(state, "player") +
    '<div class="score-line">Cards played ' + score.cardsPlayed + " · Deck " + state.player.deck.length + "</div>" +
    renderLog(state) +
    '<div class="controls">' +
    '<button id="attack-all" ' + (ui.canAct ? "" : "disabled") + '>⚔ Attack all <kbd>Space</kbd></button>' +
    '<button id="end-turn" ' + (ui.canAct ? "" : "disabled") + '>End turn <kbd>Enter</kbd></button>' +
    '<button id="mute" title="Sound on/off">' + (ui.muted ? "🔇" : "🔊") + "</button>" +
    '<button id="restart" title="New duel">↻ New</button>' +
    "</div>" +
    '<div class="hint">Click a card, then a lane. Keys 1-5 + Q/W/E.</div>' +
    "</aside>"
  );
}

export function fanCardsHtml() {
  const names = ["Ash Phoenix", "Deep Leviathan", "Elder Treant", "Nova Sage", "Magma Brute"];
  return names
    .map((name, i) => '<div class="fan fan-' + i + '">' + suitArt(["ember", "tide", "thorn", "star", "ember"][i], true) + "<span>" + name + "</span></div>")
    .join("");
}

export function renderTitle() {
  return (
    '<div class="overlay title-screen">' +
    '<div class="fan-row">' + fanCardsHtml() + "</div>" +
    "<h1>EMBERFALL DUEL</h1>" +
    '<p class="tagline">Play creature cards into three lanes. Break each guard.<br>' +
    "Bring the Ember King from <b>20 life</b> to <b>zero</b> before he does the same to you.</p>" +
    '<div class="suit-row">' +
    Object.values(SUITS)
      .map((s) => '<span style="--suit:' + s.color + '">' + s.icon + " " + s.label + "</span>")
      .join("") +
    "</div>" +
    '<button id="start" class="big-button">▶ Start the duel</button>' +
    '<p class="keys">Mouse or keys 1-5, Q/W/E, Space to attack, Enter to end turn</p>' +
    "</div>"
  );
}

export function renderEnd(state) {
  const won = state.winner === "player";
  const score = scoreLine(state);
  const points = won ? 500 + score.playerLife * 40 - score.round * 10 : score.round * 25 + score.cardsPlayed * 5;
  return (
    '<div class="overlay end-screen ' + (won ? "win" : "loss") + '">' +
    '<div class="end-crown">' + (won ? "♛" : "☠") + "</div>" +
    "<h1>" + (won ? "VICTORY" : "DEFEAT") + "</h1>" +
    '<p class="tagline">' +
    (won
      ? "The Ember King's crown cools in the ash. The three lanes are yours."
      : "The Ember King keeps his burning crown. Your lanes lie in ash.") +
    "</p>" +
    '<div class="score-card">' +
    "<div><span>Score</span><b>" + Math.max(0, points) + "</b></div>" +
    "<div><span>Rounds</span><b>" + score.round + "</b></div>" +
    "<div><span>Your life</span><b>♥ " + score.playerLife + "</b></div>" +
    "<div><span>King life</span><b>♥ " + score.kingLife + "</b></div>" +
    "<div><span>Cards played</span><b>" + score.cardsPlayed + "</b></div>" +
    "</div>" +
    '<button id="again" class="big-button">↻ Duel again</button>' +
    "</div>"
  );
}
