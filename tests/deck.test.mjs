// Checks that every card's blocked words are real, obvious clues, not filler.
// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const root = new URL("..", import.meta.url);
const webCards = vm.runInNewContext(readFileSync(new URL("www/cards.js", root), "utf8") + "\nDECK_CARDS;");
const swiftCards = JSON.parse(readFileSync(new URL("DontSayIt/DontSayIt/Resources/cards.json", root), "utf8"));

// Generic words that tell the guesser nothing. A card about size itself may use size words.
const FILLER = new Set(["thing", "things", "stuff", "something", "object", "item", "word", "name", "kind", "type",
  "example", "describe", "hint", "clue", "guess", "called", "same", "common", "use", "make", "good", "nice", "very",
  "really", "place", "person", "people", "animal", "animals", "inside", "outside", "big", "small", "little", "tiny", "huge"]);
const SIZE_CARDS = new Set(["big", "small", "tiny", "huge", "little", "short", "tall", "long", "wide", "narrow"]);

const norm = s => s.toLowerCase().replace(/[^a-z0-9 ]/g, "").trim();
const stem = w => {
  for (const suf of ["ies", "es", "s", "ing", "ed"]) {
    if (w.endsWith(suf) && w.length - suf.length >= 3) return w.slice(0, -suf.length);
  }
  return w;
};
// True when one word is the other, a form of it, or a piece of it ("Snow" in "Snowman").
function overlaps(a, b) {
  if (a === b) return true;
  const [s, l] = a.length <= b.length ? [a, b] : [b, a];
  return s.length >= 3 && (l.startsWith(s) || stem(l) === stem(s) || (s.length >= 4 && l.endsWith(s)));
}

function checkDeck(cards, field) {
  const problems = [];
  const seen = new Set();
  for (const card of cards) {
    const target = norm(card.word);
    const banned = card[field];
    if (seen.has(target)) problems.push(`${card.word}: duplicate card`);
    seen.add(target);
    if (banned.length !== 5) problems.push(`${card.word}: has ${banned.length} blocked words`);
    if (new Set(banned.map(norm)).size !== banned.length) problems.push(`${card.word}: repeats a blocked word`);
    const targetParts = [target.replace(/ /g, ""), ...target.split(" ")];
    for (const word of banned) {
      const n = norm(word);
      if (FILLER.has(n) && !SIZE_CARDS.has(target)) problems.push(`${card.word}: filler "${word}"`);
      const parts = [n.replace(/ /g, ""), ...n.split(" ")];
      if (parts.some(p => targetParts.some(t => overlaps(p, t)))) problems.push(`${card.word}: "${word}" gives away the word`);
    }
  }
  return problems;
}

test("web deck has 1,000 cards with good blocked words", () => {
  assert.equal(webCards.length, 1000);
  assert.deepEqual(checkDeck(webCards, "forbidden"), []);
});

test("SwiftUI deck has 100 cards with good blocked words", () => {
  assert.equal(swiftCards.length, 100);
  assert.deepEqual(checkDeck(swiftCards, "banned"), []);
});
