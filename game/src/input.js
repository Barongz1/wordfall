// Wordfall input: keyboard and mouse, mapped onto hooks the boot code owns.
// Clicks are translated from page pixels into field coordinates, so the
// canvas can be scaled to the window without changing the hit areas.
import { FIELD, TRAY, WORD_Y } from './config.js';

export function attachInput(canvas, hooks) {
  function fieldPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (FIELD.width / rect.width),
      y: (event.clientY - rect.top) * (FIELD.height / rect.height),
    };
  }

  function slotAt(x, y) {
    if (y < TRAY.y || y > TRAY.y + TRAY.size) return -1;
    for (let i = 0; i < 7; i += 1) {
      const left = TRAY.x + i * TRAY.slot;
      if (x >= left && x < left + TRAY.size) return i;
    }
    return -1;
  }

  canvas.addEventListener('click', (event) => {
    const { x, y } = fieldPoint(event);
    const slot = slotAt(x, y);
    if (slot >= 0) {
      hooks.onSelectSlot(slot);
      return;
    }
    // Clicking the word line submits it, so the mouse alone can play.
    if (Math.abs(y - WORD_Y) < 32 && x > 300 && x < FIELD.width - 300) {
      hooks.onSubmit();
      return;
    }
    hooks.onTap();
  });

  window.addEventListener('keydown', (event) => {
    const key = event.key;
    if (key === 'Enter') {
      event.preventDefault();
      hooks.onConfirm();
    } else if (key === ' ') {
      event.preventDefault();
      hooks.onSpace();
    } else if (key === 'Backspace') {
      event.preventDefault();
      hooks.onUndo();
    } else if (key === 'Escape') {
      hooks.onClear();
    } else if (/^[a-zA-Z]$/.test(key)) {
      hooks.onLetter(key);
    }
  });
}
