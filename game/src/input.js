// Keyboard and pointer input. Held keys are not needed here; one-shot key
// presses are queued as named actions and taken once by the loop, so a press
// between two frames is never lost and never counted twice. Pointer moves and
// clicks are queued the same way, in logical (1280x720) coordinates.
export const ACTION_CONFIRM = 'confirm';
export const ACTION_END_DAY = 'endDay';
export const ACTION_PAUSE = 'pause';
export const ACTION_MUTE = 'mute';
export const ACTION_SELL = 'sell';

const TOOL_KEYS = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4, Digit6: 5 };
const TOOL_SELECT = { KeyQ: 'plant', KeyW: 'water', KeyE: 'harvest', KeyR: 'clear' };

export function createInput(canvas, toLogical) {
  const actions = [];
  let mouse = { x: -1, y: -1, inside: false };
  let click = null;
  let hover = { x: -1, y: -1 };

  function logicalFromEvent(event) {
    const rect = canvas.getBoundingClientRect();
    return toLogical(event.clientX - rect.left, event.clientY - rect.top, rect.width, rect.height);
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (TOOL_KEYS[event.code] !== undefined) {
      actions.push({ type: 'seed', index: TOOL_KEYS[event.code] });
    } else if (TOOL_SELECT[event.code]) {
      actions.push({ type: 'tool', tool: TOOL_SELECT[event.code] });
    } else if (event.code === 'Space' || event.code === 'Enter') {
      actions.push({ type: ACTION_CONFIRM });
    } else if (event.code === 'KeyN') {
      actions.push({ type: ACTION_END_DAY });
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      actions.push({ type: ACTION_PAUSE });
    } else if (event.code === 'KeyM') {
      actions.push({ type: ACTION_MUTE });
    } else if (event.code === 'KeyV') {
      actions.push({ type: ACTION_SELL });
    } else if (event.code === 'ArrowLeft' || event.code === 'ArrowRight' || event.code === 'ArrowUp' || event.code === 'ArrowDown') {
      actions.push({ type: 'cursor', code: event.code });
    } else {
      return;
    }
    event.preventDefault();
  });

  canvas.addEventListener('pointermove', (event) => {
    const p = logicalFromEvent(event);
    mouse = { x: p.x, y: p.y, inside: true };
    hover = { x: p.x, y: p.y };
  });
  canvas.addEventListener('pointerleave', () => {
    mouse = { x: -1, y: -1, inside: false };
  });
  canvas.addEventListener('pointerdown', (event) => {
    click = logicalFromEvent(event);
    mouse = { x: click.x, y: click.y, inside: true };
  });
  window.addEventListener('blur', () => {
    mouse = { x: -1, y: -1, inside: false };
  });

  return {
    mouse() { return mouse; },
    hover() { return hover; },
    takeClick() {
      const c = click;
      click = null;
      return c;
    },
    takeActions() {
      const taken = actions.slice();
      actions.length = 0;
      return taken;
    },
  };
}
