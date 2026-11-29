// Input: keyboard + pointer-lock mouse camera control.
export function makeInput(dom) {
  const keys = new Set();
  const input = {
    up: false, down: false, left: false, right: false,
    cameraDir: { x: 0, z: 1 }, // set each frame
    pointerLocked: false,
  };

  const keyMap = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
  };

  function refresh() {
    input.up = keys.has('KeyW') || keys.has('ArrowUp');
    input.down = keys.has('KeyS') || keys.has('ArrowDown');
    input.left = keys.has('KeyA') || keys.has('ArrowLeft');
    input.right = keys.has('KeyD') || keys.has('ArrowRight');
  }

  window.addEventListener('keydown', (e) => {
    if (keyMap[e.code]) { keys.add(e.code); refresh(); e.preventDefault(); }
  });
  window.addEventListener('keyup', (e) => {
    if (keyMap[e.code]) { keys.delete(e.code); refresh(); e.preventDefault(); }
  });

  // Lose focus: clear stuck keys, release pointer
  window.addEventListener('blur', () => { keys.clear(); refresh(); setLocked(false); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { keys.clear(); refresh(); setLocked(false); }
  });

  let yaw = 0, pitch = 0.42, dragging = false, lastX = 0, lastY = 0;

  function setLocked(v) {
    input.pointerLocked = v;
    window.dispatchEvent(new CustomEvent('pointerlockchange-ui', { detail: v }));
  }

  dom.addEventListener('click', () => {
    dom.requestPointerLock && dom.requestPointerLock();
  });

  document.addEventListener('pointerlockchange', () => {
    setLocked(document.pointerLockElement === dom);
  });

  document.addEventListener('mousemove', (e) => {
    if (input.pointerLocked) {
      yaw -= e.movementX * 0.0022;
      pitch = Math.max(0.12, Math.min(1.25, pitch + e.movementY * 0.0022));
    } else {
      // Drag fallback (not pointer-locked)
      if (dragging) {
        yaw -= (e.clientX - lastX) * 0.005;
        pitch = Math.max(0.12, Math.min(1.25, pitch + (e.clientY - lastY) * 0.005));
      }
    }
    lastX = e.clientX; lastY = e.clientY;
  });

  dom.addEventListener('mousedown', () => { dragging = true; });
  window.addEventListener('mouseup', () => { dragging = false; });

  return {
    input,
    getYaw: () => yaw,
    getPitch: () => pitch,
    requestCapture: () => dom.requestPointerLock && dom.requestPointerLock(),
    release: () => { if (document.pointerLockElement) document.exitPointerLock(); },
  };
}
