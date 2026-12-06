// Astral Drift — keyboard + mouse input, mapped to the world's step input.
export function createInput() {
  const keys = new Set();
  const input = {
    left: false, right: false, thrust: false, brake: false,
    auto: false, waypoint: null, paused: false,
    confirm: false, restart: false,
  };
  let click = null;
  let confirmed = false;

  function refresh() {
    input.left = keys.has('ArrowLeft') || keys.has('a') || keys.has('A');
    input.right = keys.has('ArrowRight') || keys.has('d') || keys.has('D');
    input.thrust = keys.has('ArrowUp') || keys.has('w') || keys.has('W');
    input.brake = keys.has('ArrowDown') || keys.has('s') || keys.has('S');
  }

  return {
    input,
    attach(canvas, toWorld) {
      window.addEventListener('keydown', (e) => {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
        keys.add(e.key);
        if (e.key === 'q' || e.key === 'Q') input.auto = !input.auto;
        if (e.key === 'p' || e.key === 'P') input.paused = !input.paused;
        if (e.key === 'r' || e.key === 'R') input.restart = true;
        if (e.key === 'Enter' || e.key === ' ') confirmed = true;
        refresh();
      });
      window.addEventListener('keyup', (e) => {
        keys.delete(e.key);
        refresh();
      });
      canvas.addEventListener('pointerdown', (e) => {
        const rect = canvas.getBoundingClientRect();
        click = { x: e.clientX - rect.left, y: e.clientY - rect.top };
        confirmed = true;
      });
      return {
        consumeClick() {
          const c = click;
          click = null;
          return c ? toWorld(c.x, c.y) : null;
        },
        consumeConfirm() {
          const c = confirmed;
          confirmed = false;
          return c;
        },
      };
    },
  };
}
