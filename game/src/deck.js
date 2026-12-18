// Emberfall Duel card pool and deck building.
// Four suits, four tricks: Ember burns the enemy hero, Tide heals and draws,
// Thorn carries a shield that eats the first hit, Star strengthens an ally.

export const SUITS = {
  ember: { label: "Ember", icon: "▲", color: "#ff7a3c", dark: "#7a2408" },
  tide: { label: "Tide", icon: "●", color: "#3cc8ff", dark: "#0a3d5c" },
  thorn: { label: "Thorn", icon: "◆", color: "#7ee06a", dark: "#1e4d14" },
  star: { label: "Star", icon: "★", color: "#ffd94d", dark: "#6b5205" },
};

// cost, attack, health, effect kind + amount, flavour line shown on the card.
export const CARD_POOL = [
  { name: "Cinder Imp", suit: "ember", cost: 1, attack: 2, health: 1, effect: "burn", amount: 1, text: "Burn 1" },
  { name: "Ash Wolf", suit: "ember", cost: 2, attack: 3, health: 2, effect: "none", amount: 0, text: "Fast fangs" },
  { name: "Coal Brute", suit: "ember", cost: 3, attack: 4, health: 3, effect: "burn", amount: 1, text: "Burn 1" },
  { name: "Magma Brute", suit: "ember", cost: 4, attack: 5, health: 4, effect: "none", amount: 0, text: "Living lava" },
  { name: "Ash Phoenix", suit: "ember", cost: 6, attack: 6, health: 5, effect: "burn", amount: 2, text: "Burn 2" },
  { name: "Puddle Sprite", suit: "tide", cost: 1, attack: 1, health: 2, effect: "heal", amount: 1, text: "Heal 1" },
  { name: "Mist Oracle", suit: "tide", cost: 2, attack: 2, health: 3, effect: "draw", amount: 1, text: "Draw 1" },
  { name: "Tide Serpent", suit: "tide", cost: 3, attack: 3, health: 4, effect: "draw", amount: 1, text: "Draw 1" },
  { name: "Wave Warden", suit: "tide", cost: 4, attack: 3, health: 6, effect: "heal", amount: 2, text: "Heal 2" },
  { name: "Deep Leviathan", suit: "tide", cost: 5, attack: 5, health: 7, effect: "heal", amount: 3, text: "Heal 3" },
  { name: "Sprout Guard", suit: "thorn", cost: 1, attack: 1, health: 3, effect: "shield", amount: 0, text: "Shield" },
  { name: "Briar Archer", suit: "thorn", cost: 2, attack: 3, health: 2, effect: "shield", amount: 0, text: "Shield" },
  { name: "Thorn Golem", suit: "thorn", cost: 3, attack: 2, health: 6, effect: "shield", amount: 0, text: "Shield" },
  { name: "Briar Knight", suit: "thorn", cost: 4, attack: 4, health: 5, effect: "shield", amount: 0, text: "Shield" },
  { name: "Elder Treant", suit: "thorn", cost: 6, attack: 5, health: 9, effect: "shield", amount: 0, text: "Shield" },
  { name: "Spark Page", suit: "star", cost: 1, attack: 1, health: 1, effect: "buff", amount: 1, text: "Ally +1/+1" },
  { name: "Star Herald", suit: "star", cost: 3, attack: 3, health: 3, effect: "buff", amount: 1, text: "Ally +1/+1" },
  { name: "Comet Rider", suit: "star", cost: 4, attack: 5, health: 3, effect: "buff", amount: 1, text: "Ally +1/+1" },
  { name: "Nova Sage", suit: "star", cost: 5, attack: 4, health: 6, effect: "buff", amount: 2, text: "Ally +2/+2" },
];

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function nextRandom() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function shuffleSeeded(cards, rng) {
  const deck = cards.slice();
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

let nextCardId = 1;

export function instantiateCard(template) {
  return {
    id: nextCardId++,
    name: template.name,
    suit: template.suit,
    cost: template.cost,
    attack: template.attack,
    health: template.health,
    maxHealth: template.health,
    effect: template.effect,
    amount: template.amount,
    text: template.text,
    shield: template.effect === "shield",
    ready: false,
    justPlayed: false,
  };
}

// Two copies of every card: a 38-card deck with a smooth mana curve.
export function buildDeck(rng) {
  const cards = [];
  for (const template of CARD_POOL) {
    cards.push(instantiateCard(template));
    cards.push(instantiateCard(template));
  }
  return shuffleSeeded(cards, rng);
}

export function cardByName(name) {
  const template = CARD_POOL.find((c) => c.name === name);
  if (!template) throw new Error("unknown card " + name);
  return instantiateCard(template);
}
