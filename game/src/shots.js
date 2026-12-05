// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot, so the frame is what a short game really looks like and
// the same seed always gives the same frame.
import { WORDS, isWord } from './words.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 34;
const TAIL_SECONDS = 3;
const GOOD_SECONDS = 15;
const END_LIMIT_SECONDS = 600;
const STEP = 1 / 30;

/** The longest dictionary word the tray's letters can spell, or null. */
function findWord(world) {
  const have = {};
  for (const tile of world.tray) {
    if (tile !== null) have[tile.letter] = (have[tile.letter] || 0) + 1;
  }
  let best = null;
  for (const word of WORDS) {
    if (word.length < 3 || word.length > 7) continue;
    const need = {};
    for (const ch of word.toUpperCase()) need[ch] = (need[ch] || 0) + 1;
    let ok = true;
    for (const ch of Object.keys(need)) {
      if ((have[ch] || 0) < need[ch]) { ok = false; break; }
    }
    if (ok && (best === null || word.length > best.length)) best = word;
  }
  return best;
}

/** Select the word's letters in the tray, in order, and submit it. */
function playWord(world, word) {
  const used = new Set();
  for (const ch of word.toUpperCase()) {
    for (let i = 0; i < world.tray.length; i += 1) {
      const tile = world.tray[i];
      if (!used.has(i) && tile !== null && tile.letter === ch) {
        used.add(i);
        world.selectSlot(i);
        break;
      }
    }
  }
  return world.submit();
}

/** Select the first letters of a formable word without submitting, so the
 * play frame shows a word half-spelled. */
function halfSpell(world) {
  const word = findWord(world);
  if (word === null) return;
  const used = new Set();
  let taken = 0;
  for (const ch of word.toUpperCase()) {
    if (taken >= 2) break;
    for (let i = 0; i < world.tray.length; i += 1) {
      const tile = world.tray[i];
      if (!used.has(i) && tile !== null && tile.letter === ch) {
        used.add(i);
        world.selectSlot(i);
        taken += 1;
        break;
      }
    }
  }
}

/**
 * Burn a life on purpose: select three tray letters that do NOT spell a
 * word and submit them. Returns false when no such trio exists.
 */
function badMove(world) {
  const slots = [];
  for (let i = 0; i < world.tray.length; i += 1) {
    if (world.tray[i] !== null) slots.push(i);
  }
  for (let a = 0; a < slots.length; a += 1) {
    for (let b = a + 1; b < slots.length; b += 1) {
      for (let c = b + 1; c < slots.length; c += 1) {
        const word = world.tray[slots[a]].letter + world.tray[slots[b]].letter + world.tray[slots[c]].letter;
        if (!isWord(word.toLowerCase())) {
          world.selectSlot(slots[a]);
          world.selectSlot(slots[b]);
          world.selectSlot(slots[c]);
          world.submit();
          return true;
        }
      }
    }
  }
  return false;
}

/**
 * Set `world` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    // Play well, then stop submitting for the last few seconds so fresh
    // letters pile up in the tray for the frame.
    for (let index = 0; index < PLAY_SECONDS / STEP; index += 1) {
      const elapsed = index * STEP;
      if (elapsed < PLAY_SECONDS - TAIL_SECONDS) {
        const word = findWord(world);
        if (word !== null) playWord(world, word);
      }
      if (world.step(STEP) & EVENT_OVER) break;
    }
    halfSpell(world);
    const over = world.over;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.score };
  }
  // end: play well for a while to earn a real score, then play badly until
  // the lives run out, as a hurried player would.
  let elapsed = 0;
  for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
    elapsed += STEP;
    if (elapsed < GOOD_SECONDS) {
      const word = findWord(world);
      if (word !== null) playWord(world, word);
    } else {
      badMove(world);
    }
    if (world.step(STEP) & EVENT_OVER) break;
  }
  return { screen: SCREEN_OVER, best: world.score };
}
