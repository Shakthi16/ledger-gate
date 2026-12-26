// Hand-painted textures, drawn on canvas at load time (zero download).
import * as THREE from '../vendor/three/three.module.js';

let seed = 7;
export const rnd = (a = 0, b = 1) => {
  seed = (seed * 16807) % 2147483647;
  return a + (seed / 2147483647) * (b - a);
};

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}
function tex(c, { color = true, repeat } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (repeat) t.repeat.set(...repeat);
  return t;
}
// Normal map derived from the painted luminance (Sobel).
function normalFrom(c, strength = 2) {
  const { width: w, height: h } = c;
  const src = c.getContext('2d').getImageData(0, 0, w, h).data;
  const [n, g] = canvas(w, h);
  const out = g.createImageData(w, h);
  const L = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (L(x + 1, y) - L(x - 1, y)) * strength;
    const dy = (L(x, y + 1) - L(x, y - 1)) * strength;
    const l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    out.data[i] = (-dx / l * 0.5 + 0.5) * 255;
    out.data[i + 1] = (dy / l * 0.5 + 0.5) * 255;
    out.data[i + 2] = (1 / l * 0.5 + 0.5) * 255;
    out.data[i + 3] = 255;
  }
  g.putImageData(out, 0, 0);
  return tex(n, { color: false });
}
function blobs(g, w, h, n, colors, r0, r1, alpha = 1) {
  g.globalAlpha = alpha;
  for (let i = 0; i < n; i++) {
    const x = rnd(0, w), y = rnd(0, h), r = rnd(r0, r1);
    g.fillStyle = colors[Math.floor(rnd(0, colors.length - 0.001))];
    for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {   // tileable
      if (x + ox < -r || x + ox > w + r || y + oy < -r || y + oy > h + r) continue;
      g.beginPath();
      g.ellipse(x + ox, y + oy, r, r * rnd(0.6, 1), rnd(0, 3.14), 0, 6.29);
      g.fill();
    }
  }
  g.globalAlpha = 1;
}

export function wood() {
  const [c, g] = canvas(512, 512);
  g.fillStyle = '#a9774a'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) {
    const y = rnd(0, 512), x = rnd(-100, 512), len = rnd(60, 340);
    g.strokeStyle = ['#8a5c36', '#c0915f', '#7a4f2e', '#b58455', '#d0a474'][i % 5];
    g.globalAlpha = rnd(0.2, 0.65); g.lineWidth = rnd(0.6, 3);
    g.beginPath(); g.moveTo(x, y);
    g.bezierCurveTo(x + len * 0.3, y + rnd(-5, 5), x + len * 0.6, y + rnd(-5, 5), x + len, y + rnd(-3, 3));
    g.stroke();
  }
  for (let i = 0; i < 9; i++) {
    const x = rnd(0, 512), y = rnd(0, 512);
    for (let r = 11; r > 1; r -= 2) {
      g.globalAlpha = 0.55; g.strokeStyle = r % 4 === 3 ? '#5d391f' : '#97683e'; g.lineWidth = 1.6;
      g.beginPath(); g.ellipse(x, y, r * 1.9, r * 0.8, 0, 0, 6.29); g.stroke();
    }
  }
  g.globalAlpha = 1;
  return { map: tex(c), normalMap: normalFrom(c, 2.2) };
}

export function soil() {
  const [c, g] = canvas(512, 512);
  g.fillStyle = '#4a3020'; g.fillRect(0, 0, 512, 512);
  blobs(g, 512, 512, 2600, ['#3a2417', '#5c3d28', '#2f1d12', '#6b4a31'], 2, 9, 0.85);
  blobs(g, 512, 512, 500, ['#8a6a4a', '#a58660'], 0.8, 2.4, 0.7);
  return { map: tex(c), normalMap: normalFrom(c, 3.5) };
}

export function grass() {
  const [c, g] = canvas(512, 512);
  g.fillStyle = '#7d9642'; g.fillRect(0, 0, 512, 512);
  blobs(g, 512, 512, 90, ['#8ca34b', '#6c873a', '#97a852'], 20, 60, 0.35);
  for (let i = 0; i < 9000; i++) {
    const x = rnd(0, 512), y = rnd(0, 512);
    g.strokeStyle = ['#5e7b32', '#97ae52', '#718e3d', '#a8b962'][i % 4];
    g.globalAlpha = 0.6; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-3, 3), y - rnd(3, 8)); g.stroke();
  }
  g.globalAlpha = 1;
  return { map: tex(c), normalMap: normalFrom(c, 1.2) };
}

export function gravel() {
  const [c, g] = canvas(512, 512);
  g.fillStyle = '#b39469'; g.fillRect(0, 0, 512, 512);
  blobs(g, 512, 512, 1500, ['#d9c29a', '#a98d68', '#b79c76', '#e4d3b0', '#93795a'], 2, 8);
  return { map: tex(c), normalMap: normalFrom(c, 2.5) };
}

export function strata() {
  const [c, g] = canvas(512, 256);
  const bands = [['#7b9444', 0], ['#6a4529', 22], ['#85603d', 90], ['#6d4c31', 160], ['#8e7a62', 215]];
  for (const [col, y] of bands) {
    g.fillStyle = col; g.beginPath(); g.moveTo(0, 256); g.lineTo(0, y);
    for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + (x % 512 === 0 ? 0 : rnd(-8, 8)));
    g.lineTo(512, 256); g.fill();
  }
  blobs(g, 512, 256, 260, ['#a8937a', '#4d321e', '#97795a'], 2, 9, 0.7);
  return { map: tex(c), normalMap: normalFrom(c, 2) };
}

// Leaf surface: u across the blade, v from base to tip.
export function leaf(base, vein, edge) {
  const [c, g] = canvas(256, 256);
  const gr = g.createLinearGradient(0, 0, 256, 0);
  gr.addColorStop(0, edge); gr.addColorStop(0.5, base); gr.addColorStop(1, edge);
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  blobs(g, 256, 256, 700, [edge, base, vein], 1, 6, 0.13);
  g.strokeStyle = vein; g.lineCap = 'round';
  g.globalAlpha = 0.9; g.lineWidth = 6; g.beginPath(); g.moveTo(128, 256); g.lineTo(128, 8); g.stroke();
  for (let i = 0; i < 7; i++) {
    const y = 236 - i * 31;
    for (const s of [-1, 1]) {
      g.globalAlpha = 0.65; g.lineWidth = 3 - i * 0.25;
      g.beginPath(); g.moveTo(128, y); g.quadraticCurveTo(128 + s * 55, y - 12, 128 + s * 118, y - 44); g.stroke();
    }
  }
  g.globalAlpha = 1;
  return { map: tex(c), normalMap: normalFrom(c, 1.5) };
}

export function speckle(base, dots, n = 500) {
  const [c, g] = canvas(256, 256);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  blobs(g, 256, 256, n, dots, 1, 7, 0.4);
  return { map: tex(c), normalMap: normalFrom(c, 1) };
}

export function straw() {
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#caa24e'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 700; i++) {
    const x = rnd(0, 256), y = rnd(0, 256);
    g.strokeStyle = ['#e8c873', '#a67f31', '#d8b35c'][i % 3]; g.lineWidth = 2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-6, 6), y + rnd(10, 30)); g.stroke();
  }
  return { map: tex(c), normalMap: normalFrom(c, 2) };
}

export function sign(text) {
  const [c, g] = canvas(256, 128);
  g.fillStyle = '#d9bd85'; g.fillRect(0, 0, 256, 128);
  g.strokeStyle = '#6b4526'; g.lineWidth = 10; g.strokeRect(5, 5, 246, 118);
  g.fillStyle = '#1f1208'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `800 ${text.length > 6 ? 48 : 70}px "JetBrains Mono", monospace`;
  g.fillText(text, 128, 68);
  return tex(c);
}

export function cloth(color, emblem) {
  const [c, g] = canvas(256, 160);
  g.fillStyle = color; g.fillRect(0, 0, 256, 160);
  for (let x = 0; x < 256; x += 3) { g.fillStyle = `rgba(255,255,255,${rnd(0, 0.09)})`; g.fillRect(x, 0, 1, 160); }
  for (let y = 0; y < 160; y += 3) { g.fillStyle = `rgba(0,0,0,${rnd(0, 0.09)})`; g.fillRect(0, y, 256, 1); }
  g.strokeStyle = '#f5e9cc'; g.lineWidth = 4; g.setLineDash([10, 7]); g.strokeRect(10, 10, 236, 140);
  g.setLineDash([]); g.fillStyle = '#f5e9cc'; g.font = '700 74px serif';
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(emblem, 116, 84);
  return tex(c);
}

export function hex() {
  const [c, g] = canvas(512, 512);
  g.clearRect(0, 0, 512, 512);
  g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(0, 0, 512, 512);
  const r = 512 / 18, h = 512 / 12;
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 4;
  for (let col = -1; col <= 12; col++) for (let row = -1; row <= 13; row++) {
    const cx = col * r * 1.5, cy = row * h + ((col & 1) ? h / 2 : 0);
    g.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = k * Math.PI / 3, x = cx + r * Math.cos(a), y = cy + (h / 2) * Math.sin(a) / Math.sin(Math.PI / 3);
      k ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.closePath(); g.stroke();
  }
  return tex(c);
}

export function radial(inner = 'rgba(0,0,0,1)', outer = 'rgba(0,0,0,0)') {
  const [c, g] = canvas(128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, inner); gr.addColorStop(1, outer);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return tex(c);
}
export function softRect() {
  const [c, g] = canvas(256, 160);
  g.shadowColor = '#fff'; g.shadowBlur = 26; g.shadowOffsetX = 1000;
  g.fillStyle = '#fff'; g.fillRect(-1000 + 30, 30, 196, 100);
  return tex(c);
}
export function ripples() {
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
  blobs(g, 256, 256, 130, ['#b0b0b0', '#505050', '#999999'], 6, 22, 0.35);
  return normalFrom(c, 2.4);
}
export function streak() {
  const [c, g] = canvas(256, 8);
  for (let x = 0; x < 256; x++) {
    g.fillStyle = `rgba(255,255,255,${0.3 + 0.7 * Math.pow(Math.sin((x / 64) * Math.PI) ** 2, 3)})`;
    g.fillRect(x, 0, 1, 8);
  }
  return tex(c);
}
