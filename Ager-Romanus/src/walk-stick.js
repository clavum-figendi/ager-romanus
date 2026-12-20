// Feed the same four movement directions to the street and interior controllers.
export function stickDirections(x,y) {
  const keys = new Set();
  const length = Math.hypot(x,y);
  if (length < 8) return keys;
  if (Math.abs(x) > length * .38) keys.add(x < 0 ? 'left' : 'right');
  if (Math.abs(y) > length * .38) keys.add(y < 0 ? 'forward' : 'back');
  return keys;
}

export function bindWalkStick(pad,move) {
  let pointer = null, held = new Set();
  const thumb = pad.querySelector('i');
  function set(x,y) {
    const next = stickDirections(x,y);
    for (const key of held) if (!next.has(key)) move(key,false);
    for (const key of next) if (!held.has(key)) move(key,true);
    held = next;
    const scale = Math.min(1,28 / (Math.hypot(x,y) || 1));
    thumb.style.transform = `translate(${x*scale}px,${y*scale}px)`;
  }
  function track(event) {
    if (pointer !== event.pointerId) return;
    const box = pad.getBoundingClientRect();
    set(event.clientX-box.left-box.width/2,event.clientY-box.top-box.height/2);
  }
  function stop(event) {
    if (pointer === null || (event?.pointerId != null && pointer !== event.pointerId)) return;
    pointer = null;
    set(0,0);
  }
  pad.addEventListener('pointerdown', event => {
    if (pointer !== null || event.button !== 0) return;
    event.preventDefault();
    pointer = event.pointerId;
    pad.setPointerCapture(pointer);
    track(event);
  });
  pad.addEventListener('pointermove',track);
  for (const type of ['pointerup','pointercancel','lostpointercapture']) pad.addEventListener(type,stop);
  window.addEventListener('blur',stop);
  window.addEventListener('resize',stop);
  document.addEventListener('visibilitychange',stop);
  return stop;
}
