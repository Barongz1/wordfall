// Wordfall boot: reads ?shot= for a deterministic screenshot scene, or runs
// the interactive game loop. The world is pure logic (world.js); this file
// owns the screen, the canvas sizing, the sounds and the input hooks.
import { FIELD } from './config.js';
import { createWorld, EVENT_WORD, EVENT_MISS } from './world.js';
import { draw, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';
import { stageShot } from './shots.js';
import { attachInput } from './input.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

function fit() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
}
window.addEventListener('resize', fit);
fit();

// Small WebAudio beeps, no sound files. The context is created on the first
// user gesture, as browsers require.
let audio = null;
function beep(freq, ms, type) {
  try {
    if (audio === null) audio = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.12, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + ms / 1000);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + ms / 1000);
  } catch {
    // Sound is garnish; a browser without audio still plays.
  }
}

// Screenshot export: when a shot scene is opened with png=1, offer a button
// that downloads the game's own canvas as a PNG. The file names match
// shots.json (1-start.png, 2-play.png, 3-end.png). The button is a DOM
// element, so it never appears in the downloaded image; the download runs
// from the click, the user gesture browsers require for downloads.
const SHOT_FILES = { start: '1-start.png', play: '2-play.png', end: '3-end.png' };
function showExportButton(shotName) {
  const fileName = SHOT_FILES[shotName] || `wordfall-${shotName}.png`;
  // Fail fast: a browser without canvas.toBlob cannot export at all, so say
  // so in the status line instead of offering a button that does nothing.
  if (typeof canvas.toBlob !== 'function') {
    if (status !== null) status.textContent = `Wordfall screenshot: ${shotName}. This browser cannot export PNGs.`;
    return;
  }
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Save screenshot';
  button.style.cssText = [
    'position: fixed', 'right: 12px', 'bottom: 12px', 'z-index: 10',
    'padding: 10px 16px', 'font: 600 15px system-ui, sans-serif',
    'color: #eef3ff', 'background: #22304a', 'border: 2px solid #3a4f78',
    'border-radius: 10px', 'cursor: pointer',
  ].join('; ');
  button.addEventListener('click', () => {
    canvas.toBlob((blob) => {
      if (blob === null) return;
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = fileName;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      // Confirm the download started and stop a second click firing another.
      button.textContent = 'Saved ✓';
      button.disabled = true;
    }, 'image/png');
  });
  document.body.appendChild(button);
  if (status !== null) status.textContent = `Wordfall screenshot: ${shotName}. Press Save screenshot to download ${fileName}.`;
}

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || '1') || 1;
const png = params.get('png') === '1';

if (shot !== null) {
  // Screenshot scene: stage the deterministic scene and draw one frame.
  const world = createWorld(seed);
  const staged = stageShot(shot, world);
  draw(ctx, world, staged.screen, staged.best);
  if (status !== null) status.textContent = `Wordfall screenshot: ${shot}`;
  if (png) showExportButton(shot);
} else {
  let world = createWorld((Math.random() * 2147483647) | 0);
  let screen = SCREEN_TITLE;
  let best = 0;
  let last = performance.now();

  function startGame() {
    world = createWorld((Math.random() * 2147483647) | 0);
    screen = SCREEN_PLAY;
    if (status !== null) status.textContent = 'Wordfall: spell words from the falling letters.';
  }

  attachInput(canvas, {
    onSelectSlot(index) {
      if (screen !== SCREEN_PLAY) return;
      world.selectSlot(index);
      beep(520, 40, 'sine');
    },
    onLetter(ch) {
      if (screen !== SCREEN_PLAY) return;
      world.selectLetter(ch);
      beep(520, 40, 'sine');
    },
    onSubmit() {
      if (screen !== SCREEN_PLAY) return;
      const events = world.submit();
      if (events & EVENT_WORD) beep(880, 120, 'sine');
      else if (events & EVENT_MISS) beep(160, 200, 'sawtooth');
    },
    onConfirm() {
      if (screen === SCREEN_TITLE) startGame();
      else if (screen === SCREEN_OVER) startGame();
      else if (screen === SCREEN_PLAY) {
        const events = world.submit();
        if (events & EVENT_WORD) beep(880, 120, 'sine');
        else if (events & EVENT_MISS) beep(160, 200, 'sawtooth');
      }
    },
    onSpace() {
      if (screen === SCREEN_TITLE) startGame();
      else if (screen === SCREEN_PLAY) world.dropNow();
    },
    onUndo() {
      if (screen === SCREEN_PLAY) world.undo();
    },
    onClear() {
      if (screen === SCREEN_PLAY) world.clearSelection();
    },
    onTap() {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
    },
  });

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (screen === SCREEN_PLAY) {
      world.step(dt);
      if (world.over) {
        screen = SCREEN_OVER;
        if (world.score > best) best = world.score;
        beep(220, 400, 'triangle');
        if (status !== null) status.textContent = `Game over. Final score ${world.score}.`;
      }
    }
    draw(ctx, world, screen, best);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
