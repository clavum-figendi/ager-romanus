// Whether this browser hands back what was drawn. One that hides its device (Firefox's resistFingerprinting, the Tor Browser)
// gives stripes or noise instead of a picture that a page reads from its own canvas; Brave alters a bit here and there.
let answer;
export function candid() {
  if (answer === undefined) {
    const canvas = document.createElement('canvas'), ink = [200, 60, 20, 255]; canvas.width = canvas.height = 4;
    const c = canvas.getContext('2d', { willReadFrequently: true }); c.fillStyle = `rgb(${ink.slice(0, 3)})`; c.fillRect(0, 0, 4, 4);
    answer = c.getImageData(0, 0, 4, 4).data.every((v, i) => Math.abs(v - ink[i % 4]) < 9);
  }
  return answer;
}
