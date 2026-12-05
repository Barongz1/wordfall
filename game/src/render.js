// Wordfall renderer: draws the world on a canvas. Three screens: the title
// (with the how-to-play panel, so the screenshots carry the rules), the game
// itself, and game over. All colours and fonts are inline — no external
// assets, no network.
import { FIELD, TRAY, WORD_Y, MESSAGE_Y, HUD_Y, LETTER_POINTS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const BG_TOP = '#0e1420';
const BG_BOTTOM = '#1a2436';
const PANEL = '#22304a';
const PANEL_EDGE = '#3a4f78';
const INK = '#eef3ff';
const DIM = '#9fb0d0';
const ACCENT = '#7dd3fc';
const GOLD = '#fbbf24';
const GOLD_DARK = '#92400e';
const GREEN = '#4ade80';
const RED = '#f87171';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function tile(ctx, x, y, size, letter, golden, selected, ghost) {
  ctx.save();
  if (ghost) ctx.globalAlpha = 0.55;
  roundRect(ctx, x - size / 2, y - size / 2, size, size, 12);
  ctx.fillStyle = golden ? GOLD : selected ? '#1d4ed8' : '#2c3d63';
  ctx.fill();
  ctx.lineWidth = selected ? 4 : 2;
  ctx.strokeStyle = golden ? '#fde68a' : selected ? ACCENT : PANEL_EDGE;
  ctx.stroke();
  ctx.fillStyle = golden ? GOLD_DARK : INK;
  ctx.font = `bold ${Math.round(size * 0.52)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, x, y - 2);
  ctx.font = `bold ${Math.round(size * 0.2)}px system-ui, sans-serif`;
  ctx.fillStyle = golden ? GOLD_DARK : DIM;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.fillText(String(LETTER_POINTS[letter] || 1), x + size / 2 - 8, y + size / 2 - 6);
  ctx.restore();
}

function drawHud(ctx, world) {
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.fillText(`Score ${world.score}`, 32, HUD_Y);
  ctx.textAlign = 'center';
  ctx.fillStyle = RED;
  ctx.fillText('♥'.repeat(world.lives) + '♡'.repeat(3 - world.lives), FIELD.width / 2, HUD_Y);
  ctx.textAlign = 'right';
  ctx.fillStyle = DIM;
  ctx.fillText(`Level ${world.level()}   Words ${world.wordsFound}`, FIELD.width - 32, HUD_Y);
}

function drawTray(ctx, world) {
  for (let i = 0; i < world.tray.length; i += 1) {
    const cx = TRAY.x + i * TRAY.slot + TRAY.size / 2;
    const cy = TRAY.y + TRAY.size / 2;
    roundRect(ctx, cx - TRAY.size / 2, cy - TRAY.size / 2, TRAY.size, TRAY.size, 12);
    ctx.fillStyle = '#141d2e';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#2a3a5c';
    ctx.stroke();
    const t = world.tray[i];
    if (t !== null) {
      const lift = t.selected ? -14 : 0;
      tile(ctx, cx, cy + lift, TRAY.size, t.letter, t.golden, t.selected, false);
    }
  }
}

function drawWordLine(ctx, world) {
  const word = world.currentWord();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillStyle = word.length > 0 ? ACCENT : DIM;
  ctx.fillText(word.length > 0 ? word : '— spell a word —', FIELD.width / 2, WORD_Y);
  if (word.length > 0) {
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillStyle = DIM;
    ctx.fillText('Enter / Submit to play it', FIELD.width / 2, WORD_Y + 34);
  }
  if (world.message !== '') {
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = world.message.startsWith('+') ? GREEN : RED;
    ctx.fillText(world.message, FIELD.width / 2, MESSAGE_Y);
  }
}

function drawFalling(ctx, world) {
  const f = world.falling;
  if (f === null) return;
  ctx.save();
  ctx.setLineDash([6, 8]);
  ctx.strokeStyle = '#2a3a5c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(f.x, 170);
  ctx.lineTo(f.x, TRAY.y - 6);
  ctx.stroke();
  ctx.restore();
  tile(ctx, f.x, Math.max(f.y, 200), 64, f.letter, f.golden, false, true);
}

function drawPlay(ctx, world) {
  drawHud(ctx, world);
  drawWordLine(ctx, world);
  drawFalling(ctx, world);
  drawTray(ctx, world);
  ctx.textAlign = 'center';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText('Click letters or type them • Enter submits • Backspace undoes • Space drops the falling letter', FIELD.width / 2, FIELD.height - 18);
}

function drawTitle(ctx, world, best) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = ACCENT;
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('WORDFALL', FIELD.width / 2, 108);
  ctx.fillStyle = INK;
  ctx.font = '24px system-ui, sans-serif';
  ctx.fillText('Letters rain down. You spell the words.', FIELD.width / 2, 164);
  // How-to-play panel: the rules, the controls and the twist, on screen so
  // the screenshots carry them.
  roundRect(ctx, 130, 200, 700, 300, 16);
  ctx.fillStyle = PANEL;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = PANEL_EDGE;
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('How to play', 158, 232);
  ctx.font = '19px system-ui, sans-serif';
  const lines = [
    '• Letters rain into the tray — 7 slots, no more.',
    '• Click or type letters to spell a word (3+ letters).',
    '• Enter submits: a real word scores and clears its tiles.',
    '• A wrong word costs a life. Three lives, then it is over.',
    '• Golden tiles score double. The tray filling up ends the game.',
    '• THE ECHO: every word you play sends its first letter back',
    '   as a free bonus tile — reuse it in your next word!',
    '• Controls: mouse click • type letters • Enter submit',
    '   Backspace undo • Esc clear • Space drop the falling letter',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 158, 264 + i * 28));
  ctx.textAlign = 'center';
  ctx.fillStyle = GREEN;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Click or press Enter to play', FIELD.width / 2, 548);
  if (best > 0) {
    ctx.fillStyle = DIM;
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText(`Best score so far: ${best}`, FIELD.width / 2, 586);
  }
}

function drawOver(ctx, world) {
  drawHud(ctx, world);
  drawTray(ctx, world);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = RED;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('GAME OVER', FIELD.width / 2, 200);
  ctx.fillStyle = INK;
  ctx.font = '26px system-ui, sans-serif';
  ctx.fillText(
    world.overReason === 'lives' ? 'Out of lives — three wrong words.' : 'The tray filled up — nowhere left to land.',
    FIELD.width / 2, 256,
  );
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillStyle = ACCENT;
  ctx.fillText(`Final score: ${world.score}`, FIELD.width / 2, 320);
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillStyle = DIM;
  ctx.fillText(
    `Words found: ${world.wordsFound}    Best word: ${world.bestWord === '' ? '—' : world.bestWord + ' (+' + world.bestScore + ')'}`,
    FIELD.width / 2, 366,
  );
  ctx.fillStyle = GREEN;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Press R or click to play again', FIELD.width / 2, 430);
}

export function draw(ctx, world, screen, best) {
  const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  gradient.addColorStop(0, BG_TOP);
  gradient.addColorStop(1, BG_BOTTOM);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  if (screen === SCREEN_TITLE) drawTitle(ctx, world, best);
  else if (screen === SCREEN_OVER) drawOver(ctx, world);
  else drawPlay(ctx, world);
}
