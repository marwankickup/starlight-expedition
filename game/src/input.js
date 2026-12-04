// Keyboard + mouse input for Starlight Expedition.
// Keys are read per frame; edge-triggered actions (scan, land, pause) fire once per press.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    up: false, down: false, left: false, right: false, brake: false,
    scan: false, land: false, anyKey: false,
    mouse: { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 },
    paused: false,
  };
  let scanQueued = false, landQueued = false, anyQueued = false;

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.key.toLowerCase());
    anyQueued = true;
    if (e.key.toLowerCase() === 'e') scanQueued = true;
    if (e.key.toLowerCase() === 'l') landQueued = true;
    if (e.key.toLowerCase() === 'p') input.paused = !input.paused;
    if (e.key.toLowerCase() === 'm') input.muteToggle = true;
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.clickX = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouse.clickY = (e.clientY - r.top) * (canvas.height / r.height);
    input.mouse.clicked = true;
    anyQueued = true;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  input.poll = () => {
    input.up = keys.has('w') || keys.has('arrowup');
    input.down = keys.has('s') || keys.has('arrowdown');
    input.left = keys.has('a') || keys.has('arrowleft');
    input.right = keys.has('d') || keys.has('arrowright');
    input.brake = keys.has(' ');
    input.scan = scanQueued;
    input.land = landQueued;
    input.anyKey = anyQueued;
    scanQueued = false; landQueued = false; anyQueued = false;
    const c = input.mouse.clicked;
    input.mouse.clicked = false;
    return c;
  };
  return input;
}
