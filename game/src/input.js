// Keyboard and pointer input. Held keys are read as state; one-shot presses are queued and
// consumed by the frame that handles them, so a press between frames is never lost.
const HELD = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'Space', 'ShiftLeft', 'ShiftRight', 'KeyE', 'KeyF', 'KeyM', 'Tab', 'Enter', 'Escape',
]);

export function createInput(canvas) {
  const down = new Set();
  const pressed = new Set();
  const pointer = { x: 0, y: 0, clicked: false };
  const buttons = new Set();

  window.addEventListener('keydown', (event) => {
    if (!HELD.has(event.code)) return;
    if (!event.repeat) pressed.add(event.code);
    down.add(event.code);
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    down.delete(event.code);
    if (HELD.has(event.code)) event.preventDefault();
  });
  window.addEventListener('blur', () => down.clear());
  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 1280;
    pointer.y = ((event.clientY - rect.top) / rect.height) * 720;
  });
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button === 0) {
      buttons.add(0);
      pointer.clicked = true;
    }
    if (event.button === 2) buttons.add(2);
  });
  window.addEventListener('pointerup', (event) => buttons.delete(event.button));
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    down,
    pointer,
    held(...codes) {
      return codes.some((code) => down.has(code));
    },
    pressed(...codes) {
      for (const code of codes) {
        if (pressed.has(code)) {
          pressed.delete(code);
          return true;
        }
      }
      return false;
    },
    takeClick() {
      if (!pointer.clicked) return false;
      pointer.clicked = false;
      return true;
    },
    endFrame() {
      pressed.clear();
    },
  };
}
