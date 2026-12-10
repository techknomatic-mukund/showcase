import { CanvasTexture, SRGBColorSpace, TextureLoader } from 'three';

// Draws the same abstract "UI" layouts as the Phase-1 previews onto a canvas, so each station's
// holo-screen has a real GPU texture. If a project later gets a real screenshot (`image`), that is used instead.
const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

export function makePreviewTexture(project) {
  if (project.image) {
    const t = new TextureLoader().load(project.image);
    t.colorSpace = SRGBColorSpace;
    return t;
  }
  const W = 1024, H = 640;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  const a = project.accent;

  c.fillStyle = '#0a0c1b'; c.fillRect(0, 0, W, H);
  const g = c.createRadialGradient(W * 0.8, 0, 0, W * 0.8, 0, W * 0.8);
  g.addColorStop(0, `${a}66`); g.addColorStop(1, 'transparent');
  c.fillStyle = g; c.fillRect(0, 0, W, H);

  // window chrome
  c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(0, 0, W, 54);
  ['#ff5f57', '#febc2e', '#28c840'].forEach((col, i) => { c.fillStyle = col; c.beginPath(); c.arc(34 + i * 28, 27, 8, 0, 7); c.fill(); });

  const card = (x, y, w, h, hot) => {
    rr(c, x, y, w, h, 16); c.fillStyle = hot ? `${a}55` : 'rgba(255,255,255,.07)'; c.fill();
    c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 2; c.stroke();
  };
  const line = (x, y, w, h = 14, al = 0.14) => { rr(c, x, y, w, h, 7); c.fillStyle = `rgba(255,255,255,${al})`; c.fill(); };
  const side = () => { rr(c, 30, 84, 170, 520, 16); const s = c.createLinearGradient(0, 84, 0, 604); s.addColorStop(0, `${a}88`); s.addColorStop(1, 'transparent'); c.fillStyle = s; c.fill(); };

  switch (project.variant) {
    case 'dashboard': {
      side(); [0, 1, 2].forEach((i) => card(230 + i * 250, 84, 230, 110, i === 0));
      for (let i = 0; i < 11; i++) { const h = 90 + ((i * 53) % 230); const x = 235 + i * 70; const gr = c.createLinearGradient(0, 600 - h, 0, 600); gr.addColorStop(0, a); gr.addColorStop(1, `${a}22`); c.fillStyle = gr; rr(c, x, 600 - h, 46, h, 8); c.fill(); }
      break;
    }
    case 'table': {
      side(); card(230, 84, 380, 100, true); card(630, 84, 360, 100);
      for (let i = 0; i < 6; i++) { line(230, 230 + i * 62, 760, 26, 0.1); line(230, 276 + i * 62 - 4, 380, 10, 0.07); }
      break;
    }
    case 'landing': {
      [0, 1, 2].forEach((i) => line(700 + i * 100, 80, 70, 14, 0.25));
      line(80, 170, 700, 38, 0.2); line(80, 230, 520, 38, 0.2); line(80, 300, 380, 16);
      rr(c, 80, 350, 200, 54, 27); c.fillStyle = a; c.fill();
      [0, 1, 2].forEach((i) => card(80 + i * 310, 450, 280, 150, i === 0));
      break;
    }
    case 'feed': {
      [0, 1, 2].forEach((i) => {
        card(110, 90 + i * 170, 800, 150);
        c.beginPath(); c.arc(170, 165 + i * 170, 34, 0, 7); c.fillStyle = a; c.fill();
        line(230, 130 + i * 170, 220, 18, 0.25); line(230, 170 + i * 170, 620, 14); line(230, 202 + i * 170, 480, 14, 0.1);
      });
      break;
    }
    default: { // mobile
      rr(c, 340, 80, 344, 600, 40); c.fillStyle = 'rgba(255,255,255,.07)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 3; c.stroke();
      line(380, 130, 160, 16, 0.25);
      for (let i = 0; i < 12; i++) { const x = 380 + (i % 4) * 74, y = 190 + Math.floor(i / 4) * 80; rr(c, x, y, 62, 62, 12); c.fillStyle = i % 4 === 3 ? `${a}99` : 'rgba(255,255,255,.1)'; c.fill(); }
    }
  }
  const t = new CanvasTexture(cv);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
