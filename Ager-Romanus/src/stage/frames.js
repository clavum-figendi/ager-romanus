// Let the GPU finish one picture before sending another. While it is busy the driver can
// still steer, and only the most recent view needs to be drawn. No synchronous GPU waits.
export function stageFrames(canvas, draw) {
  const gl = canvas.getContext('webgl2');
  let fence = null, dirty = true;
  const release = () => { if (fence) gl.deleteSync(fence); fence = null; };
  const restore = () => { fence = null; dirty = true; };
  canvas.addEventListener('webglcontextrestored', restore);
  return {
    redraw() { dirty = true; },
    paint(moving) {
      if (moving) dirty = true;
      if (!dirty || gl.isContextLost()) return;
      if (fence && gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) return;
      release();
      dirty = false;
      draw();
      fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
    },
    close() { canvas.removeEventListener('webglcontextrestored', restore); release(); }
  };
}
