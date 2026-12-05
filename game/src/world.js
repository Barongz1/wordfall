// Wordfall world: pure game logic, no DOM and no canvas, so the same code
// runs in the browser and in a headless Node test. Letters rain down one at
// a time and land in the tray; the player spells words from the tray.
// A valid word scores, clears its letters, and ECHOES its first letter back
// as a free bonus tile. An invalid word costs a life. The tray filling up
// with nowhere for the next letter to land ends the game, as does losing
// all three lives.
import {
  TRAY_SLOTS, START_LIVES, MIN_WORD,
  DROP_INTERVAL_START, DROP_INTERVAL_STEP, DROP_INTERVAL_MIN,
  FALL_SPEED_START, FALL_SPEED_STEP, WORDS_PER_LEVEL,
  GOLDEN_CHANCE, LETTER_POINTS, LETTER_WEIGHTS, TRAY,
} from './config.js';
import { makeRandom } from './random.js';
import { isWord } from './words.js';

export const EVENT_OVER = 1;
export const EVENT_WORD = 2;
export const EVENT_MISS = 4;

const LAND_Y = TRAY.y - 50;

export function createWorld(seed) {
  const world = {
    seed,
    rng: makeRandom(seed),
    time: 0,
    tray: new Array(TRAY_SLOTS).fill(null),
    falling: null,
    spawnTimer: 1.0,
    selection: [],
    score: 0,
    lives: START_LIVES,
    wordsFound: 0,
    bestWord: '',
    bestScore: 0,
    message: '',
    messageTimer: 0,
    over: false,
    overReason: '',

    level() {
      return 1 + Math.floor(this.wordsFound / WORDS_PER_LEVEL);
    },
    dropInterval() {
      return Math.max(
        DROP_INTERVAL_MIN,
        DROP_INTERVAL_START - DROP_INTERVAL_STEP * (this.level() - 1),
      );
    },
    fallSpeed() {
      return FALL_SPEED_START + FALL_SPEED_STEP * (this.level() - 1);
    },
    currentWord() {
      return this.selection.map((i) => this.tray[i].letter).join('');
    },
    emptySlots() {
      let count = 0;
      for (let i = 0; i < TRAY_SLOTS; i += 1) if (this.tray[i] === null) count += 1;
      return count;
    },

    reset() {
      this.rng = makeRandom(this.seed);
      this.time = 0;
      this.tray = new Array(TRAY_SLOTS).fill(null);
      this.falling = null;
      this.spawnTimer = 1.0;
      this.selection = [];
      this.score = 0;
      this.lives = START_LIVES;
      this.wordsFound = 0;
      this.bestWord = '';
      this.bestScore = 0;
      this.message = '';
      this.messageTimer = 0;
      this.over = false;
      this.overReason = '';
    },

    spawnLetter() {
      const letter = this.rng.pickWeighted(LETTER_WEIGHTS);
      // The letter falls straight toward the first empty slot, so it visibly
      // lands where it belongs.
      let slot = 0;
      for (let i = 0; i < TRAY_SLOTS; i += 1) {
        if (this.tray[i] === null) { slot = i; break; }
      }
      this.falling = {
        letter,
        golden: this.rng.next() < GOLDEN_CHANCE,
        x: TRAY.x + slot * TRAY.slot + TRAY.size / 2,
        y: -44,
      };
      // The next letter is due one interval after this one spawned, whether
      // or not it has landed yet, so the rain keeps a steady pace.
      this.spawnTimer = this.dropInterval();
    },

    landLetter() {
      const tile = this.falling;
      this.falling = null;
      for (let i = 0; i < TRAY_SLOTS; i += 1) {
        if (this.tray[i] === null) {
          this.tray[i] = { letter: tile.letter, golden: tile.golden, selected: false };
          return 0;
        }
      }
      this.over = true;
      this.overReason = 'tray';
      return EVENT_OVER;
    },

    dropNow() {
      if (this.over || this.falling === null) return 0;
      return this.landLetter();
    },

    selectSlot(index) {
      if (this.over) return;
      const tile = this.tray[index];
      if (tile === null) return;
      const at = this.selection.indexOf(index);
      if (at >= 0) {
        this.selection.splice(at, 1);
        tile.selected = false;
      } else {
        this.selection.push(index);
        tile.selected = true;
      }
    },

    selectLetter(ch) {
      if (this.over) return;
      const upper = ch.toUpperCase();
      for (let i = 0; i < TRAY_SLOTS; i += 1) {
        const tile = this.tray[i];
        if (tile !== null && !tile.selected && tile.letter === upper) {
          this.selection.push(i);
          tile.selected = true;
          return;
        }
      }
    },

    undo() {
      const index = this.selection.pop();
      if (index !== undefined && this.tray[index] !== null) this.tray[index].selected = false;
    },

    clearSelection() {
      for (const index of this.selection) {
        if (this.tray[index] !== null) this.tray[index].selected = false;
      }
      this.selection = [];
    },

    wordPoints(word, tiles) {
      let points = 0;
      for (const tile of tiles) {
        let p = LETTER_POINTS[tile.letter] || 1;
        if (tile.golden) p *= 2;
        points += p;
      }
      if (word.length > MIN_WORD) points += 2 * (word.length - MIN_WORD);
      return points;
    },

    submit() {
      if (this.over) return 0;
      const word = this.currentWord();
      if (word.length < MIN_WORD) {
        this.message = 'Too short — spell at least 3 letters';
        this.messageTimer = 1.6;
        return 0;
      }
      if (!isWord(word)) {
        this.lives -= 1;
        this.message = `"${word}" is not a word — one life lost`;
        this.messageTimer = 1.6;
        this.clearSelection();
        if (this.lives <= 0) {
          this.over = true;
          this.overReason = 'lives';
          return EVENT_MISS | EVENT_OVER;
        }
        return EVENT_MISS;
      }
      const tiles = this.selection.map((i) => this.tray[i]);
      const points = this.wordPoints(word, tiles);
      this.score += points;
      this.wordsFound += 1;
      if (points > this.bestScore) {
        this.bestScore = points;
        this.bestWord = word;
      }
      // Clear the used slots, then the ECHO: the word's first letter comes
      // back as a free bonus tile in the first empty slot.
      const echoLetter = word[0];
      for (const index of this.selection) this.tray[index] = null;
      this.selection = [];
      for (let i = 0; i < TRAY_SLOTS; i += 1) {
        if (this.tray[i] === null) {
          this.tray[i] = { letter: echoLetter, golden: false, selected: false };
          break;
        }
      }
      this.message = `+${points} — "${word}"! Echo: ${echoLetter} returns`;
      this.messageTimer = 1.8;
      return EVENT_WORD;
    },

    step(dt) {
      if (this.over) return 0;
      this.time += dt;
      if (this.messageTimer > 0) {
        this.messageTimer -= dt;
        if (this.messageTimer <= 0) this.message = '';
      }
      // The spawn clock runs whether or not a letter is falling, so the rain
      // keeps its pace and the flight time never slows it down.
      this.spawnTimer -= dt;
      if (this.falling === null && this.spawnTimer <= 0) this.spawnLetter();
      if (this.falling !== null) {
        this.falling.y += this.fallSpeed() * dt;
        if (this.falling.y >= LAND_Y) return this.landLetter();
      }
      return 0;
    },
  };
  return world;
}
