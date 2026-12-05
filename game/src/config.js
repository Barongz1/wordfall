// Wordfall configuration: every tunable number lives here, so the world,
// the renderer and the screenshot scenes all agree on the same game.
export const FIELD = { width: 960, height: 640 };
export const TRAY_SLOTS = 7;
export const START_LIVES = 3;
export const MIN_WORD = 3;
// A falling letter starts above the field and lands in the tray when it
// reaches the tray line. Drop interval shrinks as the level rises.
export const DROP_INTERVAL_START = 2.0;
export const DROP_INTERVAL_STEP = 0.12;
export const DROP_INTERVAL_MIN = 0.8;
export const FALL_SPEED_START = 520;
export const FALL_SPEED_STEP = 30;
export const WORDS_PER_LEVEL = 5;
export const GOLDEN_CHANCE = 1 / 8;
// Letter points, Scrabble-style: common letters are cheap, rare ones pay.
export const LETTER_POINTS = {
  E: 1, A: 1, I: 1, O: 1, N: 1, R: 1, T: 1, L: 1, S: 1, U: 1,
  D: 2, G: 2,
  B: 3, C: 3, M: 3, P: 3,
  F: 4, H: 4, V: 4, W: 4, Y: 4,
  K: 5,
  J: 8, X: 8,
  Q: 10, Z: 10,
};
// How often each letter rains down, weighted by English frequency.
export const LETTER_WEIGHTS = {
  E: 12, A: 9, I: 9, O: 8, N: 6, R: 6, T: 6, L: 4, S: 4, U: 4,
  D: 4, G: 3, B: 2, C: 2, M: 2, P: 2,
  F: 2, H: 2, V: 2, W: 2, Y: 2,
  K: 1, J: 1, X: 1, Q: 1, Z: 1,
};
// Tray and tile geometry, in field coordinates.
export const TRAY = { x: 148, y: 520, slot: 96, gap: 8, size: 88 };
export const WORD_Y = 470;
export const MESSAGE_Y = 440;
export const HUD_Y = 36;
