// Photo mode: redraws the current view large, in strips, so slower graphics cards don't freeze.
import { QUALITY } from './renderer.js';

const nextFrame = () => new Promise(r => setTimeout(r, 0));

export async function takePhoto(R, canvas, view, look, onProgress, wide = 3840) {
  const { gl } = R, max = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), 8192), ratio = canvas.width / canvas.height;
  let w = ratio >= 1 ? wide : Math.round(wide * ratio), h = Math.round(w / ratio);
  const k = Math.min(1, max / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k);
  const old = [canvas.width, canvas.height], strips = 24;
  R.resize(w, h); gl.enable(gl.SCISSOR_TEST);
  for (let i = 0; i < strips; i++) {
    const y0 = Math.floor((h * i) / strips), y1 = Math.floor((h * (i + 1)) / strips);
    gl.scissor(0, y0, w, y1 - y0); R.drawTrace(view, look, QUALITY.high, w, h); gl.finish(); onProgress((i + 1) / strips); await nextFrame();
  }
  gl.disable(gl.SCISSOR_TEST); canvas.width = w; canvas.height = h; R.post(w, h, { ...view, grain: 0.008 });
  const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
  [canvas.width, canvas.height] = old; return { blob, w, h };
}
