// Input: keyboard and mouse. WASD/arrows move Ryn, click harvests the nearest
// node or strikes the nearest stalker, 1-3 pick a tool, E toggles the
// fabricator, Q eats a ration, P pauses, M mutes, S saves to one of 3 slots.

export function attachInput(canvas, state, actions) {
  const keys = new Set();
  const keyMap = {
    KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowDown: 'down',
  };
  // Note: KeyS is both "move down" and "save" — save uses Shift+S instead.
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.code;
    if (keyMap[k]) { keys.add(keyMap[k]); e.preventDefault(); }
    if (k === 'Digit1') actions.selectTool(1);
    if (k === 'Digit2') actions.selectTool(2);
    if (k === 'Digit3') actions.selectTool(3);
    if (k === 'KeyE') actions.toggleFabricator();
    if (k === 'KeyQ') actions.useRation();
    if (k === 'KeyP') actions.togglePause();
    if (k === 'KeyM') actions.toggleMute();
    if (k === 'Enter') actions.start();
    if (k === 'KeyR') actions.restart();
    if (k === 'ShiftLeft' || k === 'ShiftRight') keys.add('shift');
    if (k === 'KeyS' && e.shiftKey) actions.save();
    if (k === 'Digit4') actions.useHotbar(4);
    if (k === 'Digit5') actions.useHotbar(5);
    if (k === 'Digit6') actions.useHotbar(6);
    if (k === 'Digit7') actions.useHotbar(7);
    if (k === 'Digit8') actions.useHotbar(8);
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(keyMap[e.code]);
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') keys.delete('shift');
  });
  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);
    actions.clickAt(x, y);
  });
  return keys;
}

export function moveVector(keys) {
  let dx = 0, dy = 0;
  if (keys.has('left')) dx -= 1;
  if (keys.has('right')) dx += 1;
  if (keys.has('up')) dy -= 1;
  if (keys.has('down')) dy += 1;
  if (dx !== 0 && dy !== 0) { dx *= 0.7071; dy *= 0.7071; }
  return { dx, dy };
}
