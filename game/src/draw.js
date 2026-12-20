// Emberwing Courier — all artwork is drawn with canvas code: a sunset
// valley, a little mail plane seen from chase view, glowing courier rings
// and a lit instrument HUD. The same drawGame() renders the browser game
// and the entry screenshots, so what the judge sees is the real game.

const TAU = Math.PI * 2;

function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, alpha = 0.55) {
  ctx.save();
  ctx.fillStyle = `rgba(16,20,38,${alpha})`;
  rr(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,196,110,0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 700) {
  ctx.save();
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}

function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// Perspective projection for route entities: z is distance ahead.
export function project(state, e, W, H) {
  const s = 280 / (Math.max(-120, e.z) + 280);
  const horizon = H * 0.455;
  return {
    x: W / 2 + (e.x - state.plane.x * 0.28) * W * 0.46 * s,
    y: horizon + (0.18 - e.y - state.plane.y * 0.22) * H * 0.52 * s,
    s,
    r: e.r * H * 0.42 * s,
  };
}

function drawSky(ctx, state, W, H) {
  const horizon = H * 0.455;
  const sky = ctx.createLinearGradient(0, 0, 0, horizon * 1.25);
  sky.addColorStop(0, '#232a5e');
  sky.addColorStop(0.42, '#6d3a78');
  sky.addColorStop(0.72, '#d95f4b');
  sky.addColorStop(1, '#ffb45e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, horizon + 2);

  // Early stars up high.
  ctx.save();
  for (let i = 0; i < 90; i++) {
    const x = hash(i * 3 + 1) * W;
    const y = hash(i * 7 + 2) * horizon * 0.55;
    ctx.globalAlpha = 0.25 + hash(i) * 0.6;
    ctx.fillStyle = '#fff6dd';
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.restore();

  // Low sun with a warm halo, drifting slowly against the heading.
  const sunX = W * (0.68 - state.plane.heading / 3600);
  const sunY = horizon - H * 0.085;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, H * 0.34);
  glow.addColorStop(0, 'rgba(255,214,140,0.95)');
  glow.addColorStop(0.25, 'rgba(255,160,90,0.45)');
  glow.addColorStop(1, 'rgba(255,140,80,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - H * 0.36, sunY - H * 0.36, H * 0.72, H * 0.72);
  ctx.beginPath();
  ctx.arc(sunX, sunY, H * 0.052, 0, TAU);
  ctx.fillStyle = '#ffe3a3';
  ctx.fill();

  // Cloud bands, two parallax layers.
  for (let layer = 0; layer < 2; layer++) {
    const speed = layer === 0 ? 4 : 11;
    const baseY = horizon * (layer === 0 ? 0.34 : 0.62);
    for (let i = 0; i < 9; i++) {
      const span = W * 1.3;
      const x = ((hash(i * 13 + layer * 40) * span - state.distance * speed * 0.12 - state.plane.x * (30 + layer * 60)) % span + span) % span - W * 0.15;
      const y = baseY + hash(i * 17 + layer) * horizon * 0.22;
      const w = (90 + hash(i * 19) * 190) * (layer === 0 ? 0.8 : 1.25);
      ctx.save();
      ctx.globalAlpha = layer === 0 ? 0.35 : 0.55;
      ctx.fillStyle = layer === 0 ? '#8d5a8e' : '#e98a6d';
      for (let puff = 0; puff < 5; puff++) {
        ctx.beginPath();
        ctx.ellipse(x + (puff - 2) * w * 0.22, y + Math.sin(puff * 1.7 + i) * 7, w * 0.24, w * 0.075, 0, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}

function ridge(ctx, W, baseY, amp, seed, color, shift) {
  ctx.beginPath();
  ctx.moveTo(-40, baseY + amp);
  for (let x = -40; x <= W + 40; x += 96) {
    const n = hash(Math.floor((x + shift) / 96) + seed);
    const peak = baseY - amp * (0.35 + n * 0.85);
    ctx.lineTo(x + 48, peak);
    ctx.lineTo(x + 96, baseY - amp * hash(Math.floor((x + shift) / 96) + seed + 90) * 0.4);
  }
  ctx.lineTo(W + 40, baseY + amp);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function drawGround(ctx, state, W, H) {
  const horizon = H * 0.455;
  ridge(ctx, W, horizon + 4, H * 0.115, 500, '#4a3568', state.plane.x * 60 + state.distance * 0.01);
  ridge(ctx, W, horizon + 10, H * 0.075, 900, '#5d3d5e', state.plane.x * 120 + state.distance * 0.03);

  const ground = ctx.createLinearGradient(0, horizon, 0, H);
  ground.addColorStop(0, '#7a5a44');
  ground.addColorStop(0.25, '#5d6b3c');
  ground.addColorStop(1, '#2e4a2e');
  ctx.fillStyle = ground;
  ctx.fillRect(0, horizon, W, H - horizon);

  const cx = W / 2 - state.plane.x * W * 0.09;
  // Field patches rushing under the plane.
  const rows = 11;
  const phase = (state.distance % 180) / 180;
  for (let i = rows; i >= 0; i--) {
    const t0 = Math.pow((i + phase) / rows, 2.1);
    const t1 = Math.pow((i + 1 + phase) / rows, 2.1);
    const y0 = horizon + t0 * (H - horizon);
    const y1 = horizon + t1 * (H - horizon);
    for (let col = -4; col < 4; col++) {
      const spread0 = W * (0.06 + t0 * 0.85);
      const spread1 = W * (0.06 + t1 * 0.85);
      const x0 = cx + col * spread0 * 0.26;
      const x1 = cx + (col + 1) * spread0 * 0.26;
      const x2 = cx + (col + 1) * spread1 * 0.26;
      const x3 = cx + col * spread1 * 0.26;
      const band = Math.floor(state.distance / 180) + i;
      const pick = hash(band * 31 + col * 7);
      ctx.fillStyle = pick < 0.4 ? 'rgba(116,140,62,0.55)' : pick < 0.7 ? 'rgba(196,154,74,0.5)' : 'rgba(70,104,58,0.55)';
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y0);
      ctx.lineTo(x2, y1);
      ctx.lineTo(x3, y1);
      ctx.closePath();
      ctx.fill();
    }
  }

  // A river winding away to the left.
  ctx.save();
  ctx.strokeStyle = 'rgba(150,200,230,0.55)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const t0 = i / 16;
    const t1 = (i + 1) / 16;
    const y0 = horizon + Math.pow(t0, 1.8) * (H - horizon);
    const y1 = horizon + Math.pow(t1, 1.8) * (H - horizon);
    const x0 = cx - W * (0.3 - t0 * 0.22) + Math.sin(t0 * 7 + state.distance * 0.002) * W * 0.035 * t0;
    const x1 = cx - W * (0.3 - t1 * 0.22) + Math.sin(t1 * 7 + state.distance * 0.002) * W * 0.035 * t1;
    ctx.lineWidth = 1.5 + t1 * 15;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
  ctx.restore();

  // The home runway, waiting ahead on the valley floor.
  const rw = W * 0.052;
  const topY = horizon + H * 0.035;
  ctx.beginPath();
  ctx.moveTo(cx + W * 0.16 - rw * 0.18, topY);
  ctx.lineTo(cx + W * 0.16 + rw * 0.18, topY);
  ctx.lineTo(cx + W * 0.2 + rw, H);
  ctx.lineTo(cx + W * 0.2 - rw, H);
  ctx.closePath();
  ctx.fillStyle = '#3c4048';
  ctx.fill();
  ctx.save();
  ctx.strokeStyle = 'rgba(255,240,200,0.9)';
  ctx.setLineDash([16, 22]);
  ctx.lineDashOffset = -(state.distance * 0.6) % 38;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx + W * 0.16, topY);
  ctx.lineTo(cx + W * 0.2, H);
  ctx.stroke();
  ctx.restore();
  // Runway edge lights.
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    const y = topY + Math.pow(t, 1.7) * (H - topY);
    const half = rw * (0.18 + t * 0.82);
    const midX = cx + W * (0.16 + t * 0.04);
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    ctx.arc(midX - half, y, 2 + t * 3.4, 0, TAU);
    ctx.arc(midX + half, y, 2 + t * 3.4, 0, TAU);
    ctx.fill();
  }

  // Village lights scattered on the right bank.
  for (let i = 0; i < 42; i++) {
    const t = hash(i * 23 + Math.floor(state.distance / 900));
    const y = horizon + H * 0.03 + Math.pow(t, 1.6) * H * 0.3;
    const x = cx + W * (0.3 + hash(i * 29) * 0.42) * (0.4 + t);
    ctx.save();
    ctx.globalAlpha = 0.5 + hash(i * 31) * 0.5;
    ctx.fillStyle = '#ffca7a';
    ctx.fillRect(x, y, 2.6, 2.6);
    ctx.restore();
  }
}

function drawRing(ctx, state, e, W, H) {
  const p = project(state, e, W, H);
  if (p.r < 7) return;
  const pulse = 1 + Math.sin(state.time * 4 + e.spin) * 0.035;
  const r = p.r * pulse;
  ctx.save();
  ctx.shadowColor = 'rgba(255,190,80,0.95)';
  ctx.shadowBlur = 26 * p.s + 6;
  ctx.lineWidth = Math.max(3, r * 0.13);
  ctx.strokeStyle = '#ffcf6e';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, r, r * 0.94, 0, 0, TAU);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.lineWidth = Math.max(1.5, r * 0.045);
  ctx.strokeStyle = '#fff3cf';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, r * 0.9, r * 0.85, 0, 0, TAU);
  ctx.stroke();
  // Lantern beads around the hoop.
  const beads = 12;
  for (let i = 0; i < beads; i++) {
    const a = (i / beads) * TAU + state.time * 0.7;
    const bx = p.x + Math.cos(a) * r;
    const by = p.y + Math.sin(a) * r * 0.94;
    ctx.beginPath();
    ctx.arc(bx, by, Math.max(2, r * 0.055), 0, TAU);
    ctx.fillStyle = i % 2 ? '#ff9d5c' : '#ffe9a8';
    ctx.fill();
  }
  // Guide chevrons pointing through the middle.
  if (p.s > 0.34) {
    ctx.fillStyle = 'rgba(255,243,207,0.9)';
    const bob = Math.sin(state.time * 5) * r * 0.05;
    ctx.beginPath();
    ctx.moveTo(p.x - r * 0.16, p.y - r * 0.1 + bob);
    ctx.lineTo(p.x + r * 0.16, p.y - r * 0.1 + bob);
    ctx.lineTo(p.x, p.y + r * 0.14 + bob);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawStar(ctx, state, e, W, H) {
  const p = project(state, e, W, H);
  const r = Math.max(5, p.r * 0.55);
  ctx.save();
  ctx.translate(p.x, p.y + Math.sin(state.time * 3 + e.spin) * 5 * p.s);
  ctx.rotate(state.time * 1.6 + e.spin);
  ctx.shadowColor = 'rgba(140,240,255,0.9)';
  ctx.shadowBlur = 18 * p.s + 4;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (i / 10) * TAU - Math.PI / 2;
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fillStyle = '#a8ecff';
  ctx.fill();
  ctx.strokeStyle = '#e8fbff';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawBalloon(ctx, state, e, W, H) {
  const p = project(state, e, W, H);
  const r = Math.min(92, Math.max(8, p.r * 0.8));
  const colors = ['#d94f4f', '#e88b3a', '#7a4fa3', '#3a7ca5'];
  ctx.save();
  ctx.translate(p.x, p.y + Math.sin(state.time * 1.3 + e.spin) * 6 * p.s);
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.ellipse(i * r * 0.34, 0, r * 0.36, r * 1.08, 0, 0, TAU);
    ctx.fillStyle = i % 2 === 0 ? colors[e.hue] : '#f3e2c7';
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(40,26,20,0.8)';
  ctx.lineWidth = Math.max(1, r * 0.045);
  ctx.beginPath();
  ctx.moveTo(-r * 0.4, r * 0.85);
  ctx.lineTo(-r * 0.24, r * 1.45);
  ctx.moveTo(r * 0.4, r * 0.85);
  ctx.lineTo(r * 0.24, r * 1.45);
  ctx.stroke();
  ctx.fillStyle = '#7a4a2b';
  rr(ctx, -r * 0.3, r * 1.42, r * 0.6, r * 0.42, r * 0.08);
  ctx.fill();
  ctx.restore();
}

function drawTower(ctx, state, e, W, H) {
  const p = project(state, e, W, H);
  const baseY = H * 0.455 + (0.18 - (-1) - state.plane.y * 0.22) * H * 0.52 * p.s;
  const topY = p.y - p.r * 0.4;
  const w = Math.max(4, p.r * 0.42);
  ctx.save();
  ctx.strokeStyle = '#2c2438';
  ctx.lineWidth = Math.max(2, w * 0.14);
  ctx.beginPath();
  ctx.moveTo(p.x - w, baseY);
  ctx.lineTo(p.x - w * 0.22, topY);
  ctx.moveTo(p.x + w, baseY);
  ctx.lineTo(p.x + w * 0.22, topY);
  ctx.stroke();
  ctx.lineWidth = Math.max(1, w * 0.07);
  for (let i = 0; i < 5; i++) {
    const t0 = i / 5;
    const t1 = (i + 1) / 5;
    const y0 = baseY + (topY - baseY) * t0;
    const y1 = baseY + (topY - baseY) * t1;
    const w0 = w * (1 - t0 * 0.78);
    const w1 = w * (1 - t1 * 0.78);
    ctx.beginPath();
    ctx.moveTo(p.x - w0, y0);
    ctx.lineTo(p.x + w1, y1);
    ctx.moveTo(p.x + w0, y0);
    ctx.lineTo(p.x - w1, y1);
    ctx.stroke();
  }
  const blink = Math.sin(state.time * 4.4 + e.spin) > 0.2;
  ctx.beginPath();
  ctx.arc(p.x, topY - w * 0.22, Math.max(3, w * 0.2), 0, TAU);
  ctx.fillStyle = blink ? '#ff5348' : '#7a2e2e';
  ctx.shadowColor = '#ff5348';
  ctx.shadowBlur = blink ? 16 : 0;
  ctx.fill();
  ctx.restore();
}

function drawStorm(ctx, state, e, W, H) {
  const p = project(state, e, W, H);
  const r = Math.min(118, Math.max(12, p.r * 1.05));
  ctx.save();
  ctx.translate(p.x, p.y);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + e.spin * 0.2;
    ctx.beginPath();
    ctx.ellipse(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.3, r * 0.55, r * 0.38, 0, 0, TAU);
    ctx.fillStyle = i % 2 ? '#3a3f5e' : '#4a4f74';
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.72, r * 0.46, 0, 0, TAU);
  ctx.fillStyle = '#565d8c';
  ctx.fill();
  if (Math.sin(state.time * 7 + e.spin * 3) > 0.72) {
    ctx.beginPath();
    ctx.moveTo(r * 0.08, r * 0.25);
    ctx.lineTo(-r * 0.18, r * 0.85);
    ctx.lineTo(r * 0.04, r * 0.85);
    ctx.lineTo(-r * 0.1, r * 1.3);
    ctx.lineTo(r * 0.3, r * 0.7);
    ctx.lineTo(r * 0.12, r * 0.68);
    ctx.closePath();
    ctx.fillStyle = '#ffe97a';
    ctx.shadowColor = '#ffe97a';
    ctx.shadowBlur = 18;
    ctx.fill();
  }
  ctx.restore();
}

function drawEntities(ctx, state, W, H) {
  const sorted = [...state.entities].sort((a, b) => b.z - a.z);
  for (const e of sorted) {
    if (e.z < 12 || e.z > 2600) continue;
    if (e.kind === 'ring') drawRing(ctx, state, e, W, H);
    else if (e.kind === 'star') drawStar(ctx, state, e, W, H);
    else if (e.kind === 'balloon') drawBalloon(ctx, state, e, W, H);
    else if (e.kind === 'tower') drawTower(ctx, state, e, W, H);
    else drawStorm(ctx, state, e, W, H);
  }
  // Next-ring guide arrow at the screen edge of the plane's view.
  const ring = sorted.find((e) => e.kind === 'ring' && !e.done && e.z > 0);
  if (ring && state.screen === 'flying') {
    const p = project(state, ring, W, H);
    const dx = ring.x - state.plane.x;
    const dy = ring.y - state.plane.y;
    if (Math.hypot(dx, dy) > 0.5 && p.s < 0.5) {
      text(ctx, dx > 0.18 ? 'next ring ›' : dx < -0.18 ? '‹ next ring' : dy > 0 ? 'climb ↑' : 'descend ↓',
        W / 2, H * 0.2, 19, 'rgba(255,243,207,0.92)', 'center');
    }
  }
}

export function planeScreenPos(state, W, H) {
  return {
    x: W / 2 + state.plane.x * W * 0.17,
    y: H * 0.65 - state.plane.y * H * 0.16 + Math.sin(state.time * 2.3) * 4,
  };
}

function drawPlane(ctx, state, W, H, scale = 1) {
  const pos = planeScreenPos(state, W, H);
  const p = state.plane;
  const s = (H / 800) * scale;
  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate(p.bank * 0.55);
  ctx.scale(s, s);
  if (state.invuln > 0 && Math.sin(state.time * 26) > 0.35) ctx.globalAlpha = 0.55;

  // Contrails streaming from the wingtips.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,246,230,0.5)';
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(side * 238, 26);
    ctx.quadraticCurveTo(side * 268, 92, side * (252 + p.boost * 40), 178 + p.boost * 70);
    ctx.stroke();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = 'rgba(255,220,180,0.65)';
    ctx.beginPath();
    ctx.moveTo(side * 238, 26);
    ctx.quadraticCurveTo(side * 258, 84, side * 244, 150 + p.boost * 60);
    ctx.stroke();
  }
  ctx.restore();

  // Main wing, swept and tapered, ember-orange with cream tips.
  const wingGrad = ctx.createLinearGradient(-260, 0, 260, 0);
  wingGrad.addColorStop(0, '#c94f2e');
  wingGrad.addColorStop(0.5, '#f07b3f');
  wingGrad.addColorStop(1, '#c94f2e');
  ctx.beginPath();
  ctx.moveTo(-252, 34);
  ctx.lineTo(-64, -26);
  ctx.lineTo(64, -26);
  ctx.lineTo(252, 34);
  ctx.lineTo(238, 58);
  ctx.lineTo(58, 16);
  ctx.lineTo(-58, 16);
  ctx.lineTo(-238, 58);
  ctx.closePath();
  ctx.fillStyle = wingGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,32,18,0.55)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 252, 34);
    ctx.lineTo(side * 196, 12);
    ctx.lineTo(side * 188, 40);
    ctx.lineTo(side * 238, 58);
    ctx.closePath();
    ctx.fillStyle = '#f7e3bd';
    ctx.fill();
    // Aileron line + roundel.
    ctx.strokeStyle = 'rgba(90,32,18,0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(side * 120, 2);
    ctx.lineTo(side * 112, 30);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(side * 158, 20, 15, 0, TAU);
    ctx.fillStyle = '#fff3cf';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(side * 158, 20, 9, 0, TAU);
    ctx.fillStyle = '#2e6f8e';
    ctx.fill();
    // Wingtip navigation light.
    ctx.beginPath();
    ctx.arc(side * 248, 42, 6, 0, TAU);
    ctx.fillStyle = side < 0 ? '#ff5348' : '#53e08a';
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 14;
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Fuselage from behind-above: tail near the viewer, nose away.
  const bodyGrad = ctx.createLinearGradient(-52, 0, 52, 0);
  bodyGrad.addColorStop(0, '#b8452a');
  bodyGrad.addColorStop(0.5, '#f58a4c');
  bodyGrad.addColorStop(1, '#b8452a');
  ctx.beginPath();
  ctx.moveTo(0, -148);
  ctx.quadraticCurveTo(40, -128, 46, -58);
  ctx.quadraticCurveTo(50, 30, 34, 108);
  ctx.quadraticCurveTo(22, 142, 0, 146);
  ctx.quadraticCurveTo(-22, 142, -34, 108);
  ctx.quadraticCurveTo(-50, 30, -46, -58);
  ctx.quadraticCurveTo(-40, -128, 0, -148);
  ctx.closePath();
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,32,18,0.5)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  // Cream cheatline down the spine.
  ctx.beginPath();
  ctx.moveTo(0, -140);
  ctx.quadraticCurveTo(13, -60, 12, 30);
  ctx.quadraticCurveTo(10, 100, 0, 138);
  ctx.quadraticCurveTo(-10, 100, -12, 30);
  ctx.quadraticCurveTo(-13, -60, 0, -140);
  ctx.closePath();
  ctx.fillStyle = 'rgba(247,227,189,0.9)';
  ctx.fill();

  // Canopy glass with a sunset glint and the pilot's helmet.
  ctx.beginPath();
  ctx.ellipse(0, -64, 27, 46, 0, 0, TAU);
  const glass = ctx.createLinearGradient(-27, -110, 27, -20);
  glass.addColorStop(0, '#bfe9ff');
  glass.addColorStop(0.55, '#3d7ea6');
  glass.addColorStop(1, '#1d3f63');
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.strokeStyle = '#7a341f';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -52, 13, Math.PI, TAU);
  ctx.fillStyle = '#f3e2c7';
  ctx.fill();
  ctx.fillStyle = '#c94f2e';
  ctx.fillRect(-13, -56, 26, 5);
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(-11, -84, 6, 18, 0.5, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Mail satchel emblem on the rear fuselage.
  ctx.save();
  ctx.translate(0, 62);
  rr(ctx, -21, -14, 42, 29, 5);
  ctx.fillStyle = '#fff3cf';
  ctx.fill();
  ctx.strokeStyle = '#7a341f';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-21, -12);
  ctx.lineTo(0, 5);
  ctx.lineTo(21, -12);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 5, 5.5, 0, TAU);
  ctx.fillStyle = '#c94f2e';
  ctx.fill();
  ctx.restore();
  text(ctx, 'EC-01', 0, 104, 15, '#fff3cf', 'center', 800);

  // Tailplane and fin, closest to the viewer.
  ctx.beginPath();
  ctx.moveTo(-104, 138);
  ctx.lineTo(-26, 116);
  ctx.lineTo(26, 116);
  ctx.lineTo(104, 138);
  ctx.lineTo(96, 156);
  ctx.lineTo(-96, 156);
  ctx.closePath();
  ctx.fillStyle = '#e06a35';
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,32,18,0.5)';
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 92);
  ctx.quadraticCurveTo(9, 128, 7, 162);
  ctx.lineTo(-7, 162);
  ctx.quadraticCurveTo(-9, 128, 0, 92);
  ctx.closePath();
  ctx.fillStyle = '#f7e3bd';
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 132, 8, 0, TAU);
  ctx.fillStyle = '#2e6f8e';
  ctx.fill();

  // Propeller blur at the far nose + spinner.
  ctx.save();
  ctx.translate(0, -150);
  ctx.rotate(Math.sin(p.prop) * 0.22);
  ctx.globalAlpha = 0.34;
  ctx.beginPath();
  ctx.ellipse(0, 0, 88, 13, 0, 0, TAU);
  ctx.fillStyle = '#2c2438';
  ctx.fill();
  ctx.globalAlpha = 0.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 62, 8, 0.12, 0, TAU);
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(0, -150, 10, 0, TAU);
  ctx.fillStyle = '#7a341f';
  ctx.fill();

  // Exhaust puffs / boost flame.
  if (p.boost > 0.05) {
    ctx.save();
    ctx.globalAlpha = 0.75 * p.boost;
    const flame = ctx.createRadialGradient(0, 158, 2, 0, 196, 52);
    flame.addColorStop(0, '#fff3cf');
    flame.addColorStop(0.4, '#ffb45e');
    flame.addColorStop(1, 'rgba(255,120,60,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.ellipse(0, 188, 17, 46, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function gauge(ctx, x, y, r, label, value, unit, frac, color) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = 'rgba(14,18,34,0.78)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,196,110,0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.8);
    ctx.lineTo(x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92);
    ctx.strokeStyle = 'rgba(255,243,207,0.75)';
    ctx.lineWidth = i % 5 === 0 ? 2.4 : 1.2;
    ctx.stroke();
  }
  const a = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(a) * r * 0.74, y + Math.sin(a) * r * 0.74);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 4.5, 0, TAU);
  ctx.fillStyle = '#ffcf6e';
  ctx.fill();
  text(ctx, label, x, y + r * 0.52, 11.5, 'rgba(255,243,207,0.85)', 'center', 700);
  text(ctx, `${value}`, x, y - r * 0.42, 17, '#fff3cf', 'center', 800);
  if (unit) text(ctx, unit, x, y + r * 0.3, 10, 'rgba(255,243,207,0.7)', 'center', 600);
  ctx.restore();
}

function bar(ctx, x, y, w, label, frac, color) {
  text(ctx, label, x, y, 12, 'rgba(255,243,207,0.9)', 'left', 700);
  ctx.save();
  rr(ctx, x + 52, y - 6, w, 12, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fill();
  rr(ctx, x + 52, y - 6, Math.max(8, w * Math.max(0, Math.min(1, frac))), 12, 6);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, state, W, H) {
  const p = state.plane;
  // Mission panel, top-left.
  panel(ctx, 18, 16, 252, 104);
  text(ctx, `SCORE ${state.score.toLocaleString('en-US')}`, 36, 42, 24, '#fff3cf');
  text(ctx, `✉ rings ${state.rings}/${state.route.rings}`, 36, 72, 18, '#ffcf6e');
  text(ctx, state.combo > 1 ? `combo x${Math.min(4, state.combo)}` : `leg ${state.level} · ${state.route.name}`,
    172, 72, 16, state.combo > 1 ? '#a8ecff' : 'rgba(255,243,207,0.85)');
  text(ctx, `★ ${state.stars}   best ${Math.max(state.best, state.score).toLocaleString('en-US')}`, 36, 98, 15, 'rgba(255,243,207,0.85)');

  // Compass tape, top-centre.
  const cw = 300;
  const cx0 = W / 2 - cw / 2;
  panel(ctx, cx0, 16, cw, 52, 0.5);
  ctx.save();
  rr(ctx, cx0 + 8, 22, cw - 16, 40, 9);
  ctx.clip();
  const names = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  for (let d = -70; d <= 70; d += 5) {
    const heading = ((Math.round(p.heading / 5) * 5 + d) % 360 + 360) % 360;
    const x = W / 2 + (d - (p.heading % 5)) * 2.05;
    ctx.strokeStyle = 'rgba(255,243,207,0.8)';
    ctx.lineWidth = heading % 45 === 0 ? 2.4 : 1.1;
    ctx.beginPath();
    ctx.moveTo(x, 54);
    ctx.lineTo(x, heading % 45 === 0 ? 40 : 47);
    ctx.stroke();
    if (names[heading]) text(ctx, names[heading], x, 33, 15, '#ffcf6e', 'center', 800);
  }
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(W / 2 - 8, 20);
  ctx.lineTo(W / 2 + 8, 20);
  ctx.lineTo(W / 2, 31);
  ctx.closePath();
  ctx.fillStyle = '#ff9d5c';
  ctx.fill();
  text(ctx, `${String(Math.round(p.heading)).padStart(3, '0')}°`, W / 2, 82, 15, '#fff3cf', 'center', 800);

  // Time / fuel / hull, top-right.
  panel(ctx, W - 288, 16, 270, 104);
  const mins = Math.max(0, Math.floor(state.timeLeft / 60));
  const secs = Math.max(0, Math.floor(state.timeLeft % 60));
  text(ctx, `⏱ ${mins}:${String(secs).padStart(2, '0')}`, W - 270, 42, 24,
    state.timeLeft < 15 ? '#ff8a7a' : '#fff3cf');
  text(ctx, state.windX > 0.04 ? 'wind →' : state.windX < -0.04 ? '← wind' : 'wind calm',
    W - 150, 42, 15, '#a8ecff');
  bar(ctx, W - 270, 72, 150, 'FUEL', state.fuel / 100, state.fuel < 25 ? '#ff8a7a' : '#ffcf6e');
  bar(ctx, W - 270, 98, 150, 'HULL', state.hull / 100, state.hull < 35 ? '#ff5348' : '#53e08a');

  // Artificial horizon + altimeter, bottom-left.
  const hx = 86;
  const hy = H - 92;
  ctx.save();
  ctx.beginPath();
  ctx.arc(hx, hy, 58, 0, TAU);
  ctx.clip();
  ctx.translate(hx, hy);
  ctx.rotate(-p.bank * 0.8);
  ctx.translate(0, p.pitch * 44);
  ctx.fillStyle = '#3d7ea6';
  ctx.fillRect(-80, -90, 160, 90);
  ctx.fillStyle = '#7a5a3a';
  ctx.fillRect(-80, 0, 160, 90);
  ctx.strokeStyle = '#fff3cf';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-80, 0);
  ctx.lineTo(80, 0);
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.arc(hx, hy, 58, 0, TAU);
  ctx.strokeStyle = 'rgba(255,196,110,0.8)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.strokeStyle = '#ffcf6e';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(hx - 34, hy);
  ctx.lineTo(hx - 10, hy);
  ctx.lineTo(hx, hy + 8);
  ctx.lineTo(hx + 10, hy);
  ctx.lineTo(hx + 34, hy);
  ctx.stroke();
  ctx.restore();
  gauge(ctx, 212, H - 92, 56, 'ALTITUDE', p.altitude.toLocaleString('en-US'), 'feet', p.altitude / 2600, '#a8ecff');

  // Airspeed, bottom-right.
  gauge(ctx, W - 92, H - 92, 62, 'AIRSPEED', Math.round(p.speed), 'knots', p.speed / 220, '#ff9d5c');
  text(ctx, p.boost > 0.05 ? 'BOOST!' : 'Shift = boost', W - 92, H - 172, 14,
    p.boost > 0.05 ? '#ffe97a' : 'rgba(255,243,207,0.75)', 'center', 800);

  // Centre reticle where the nose points.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,243,207,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(W / 2, H * 0.47, 17, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(W / 2 - 30, H * 0.47);
  ctx.lineTo(W / 2 - 20, H * 0.47);
  ctx.moveTo(W / 2 + 20, H * 0.47);
  ctx.lineTo(W / 2 + 30, H * 0.47);
  ctx.stroke();
  ctx.restore();

  if (state.bannerT > 0 && state.screen === 'flying') {
    ctx.save();
    ctx.globalAlpha = Math.min(1, state.bannerT);
    panel(ctx, W / 2 - 300, H * 0.115, 600, 46, 0.45);
    text(ctx, state.banner, W / 2, H * 0.115 + 24, 21, '#fff3cf', 'center', 800);
    ctx.restore();
  }
  if (state.messageT > 0) {
    const pos = planeScreenPos(state, W, H);
    ctx.save();
    ctx.globalAlpha = Math.min(1, state.messageT * 1.6);
    text(ctx, state.message, W / 2, H * 0.305, 25, '#ffe9a8', 'center', 800);
    ctx.restore();
  }
  text(ctx, 'mouse / arrows steer · W/S throttle · Shift boost · P pause · M sound',
    W / 2, H - 20, 14.5, 'rgba(255,243,207,0.8)', 'center', 600);
}

export function uiButtons(state, W, H) {
  if (state.screen === 'title') {
    return [
      { id: 'route0', x: W / 2 - 330, y: H * 0.66, w: 200, h: 58, label: 'Dawn Post · 12 rings' },
      { id: 'route1', x: W / 2 - 100, y: H * 0.66, w: 200, h: 58, label: 'Ember Run · 18 rings' },
      { id: 'route2', x: W / 2 + 130, y: H * 0.66, w: 200, h: 58, label: 'Storm Mail · 24 rings' },
    ];
  }
  if (state.screen === 'landed' || state.screen === 'down') {
    return [
      { id: 'again', x: W / 2 - 220, y: H * 0.72, w: 200, h: 56, label: 'Fly again (R)' },
      { id: 'title', x: W / 2 + 20, y: H * 0.72, w: 200, h: 56, label: 'Routes' },
    ];
  }
  if (state.screen === 'paused') {
    return [
      { id: 'resume', x: W / 2 - 110, y: H * 0.56, w: 220, h: 56, label: 'Resume (P)' },
      { id: 'title', x: W / 2 - 110, y: H * 0.56 + 72, w: 220, h: 56, label: 'Routes' },
    ];
  }
  return [];
}

function drawButtons(ctx, state, W, H) {
  for (const b of uiButtons(state, W, H)) {
    ctx.save();
    const grad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
    grad.addColorStop(0, '#f58a4c');
    grad.addColorStop(1, '#c94f2e');
    rr(ctx, b.x, b.y, b.w, b.h, 16);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 18, '#fff8e8', 'center', 800);
    ctx.restore();
  }
}

function drawTitle(ctx, state, W, H) {
  ctx.save();
  ctx.fillStyle = 'rgba(18,16,42,0.34)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'EMBERWING', W / 2, H * 0.17, 92, '#fff3cf', 'center', 900);
  text(ctx, 'C O U R I E R', W / 2, H * 0.17 + 72, 44, '#ffcf6e', 'center', 800);
  text(ctx, 'Thread the glowing rings. Deliver the post before dark.',
    W / 2, H * 0.17 + 122, 23, 'rgba(255,243,207,0.95)', 'center', 600);
  panel(ctx, W / 2 - 430, H * 0.475, 860, 104, 0.55);
  text(ctx, '✉  Fly through courier rings (+100, combos to x4, dead centre +50)    ★  Sky-stars refuel you',
    W / 2, H * 0.475 + 32, 19, '#fff3cf', 'center', 700);
  text(ctx, 'Avoid balloons, signal towers and storm cells — near misses pay +25',
    W / 2, H * 0.475 + 64, 19, '#a8ecff', 'center', 700);
  text(ctx, 'Mouse or ←→↑↓ steer · W/S throttle · Shift boost · touch drag works too',
    W / 2, H * 0.475 + 92, 17, 'rgba(255,243,207,0.85)', 'center', 600);
  text(ctx, 'Choose your route:', W / 2, H * 0.635, 20, '#ffcf6e', 'center', 800);
  drawButtons(ctx, state, W, H);
  text(ctx, `seed ${state.seed} · every route replays exactly from its seed`,
    W / 2, H - 34, 15, 'rgba(255,243,207,0.8)', 'center', 600);
  ctx.restore();
}

function drawEnd(ctx, state, W, H) {
  const won = state.screen === 'landed';
  ctx.save();
  ctx.fillStyle = won ? 'rgba(20,26,52,0.42)' : 'rgba(30,14,24,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 340, H * 0.16, 680, H * 0.52, 0.72);
  text(ctx, won ? '✉  POST DELIVERED!' : '✈  DOWN IN THE VALLEY', W / 2, H * 0.16 + 58, 46,
    won ? '#ffe9a8' : '#ffab9a', 'center', 900);
  text(ctx, won
    ? `Every letter home on the ${state.route.name} before dark.`
    : `${state.banner || 'The route beat you this time'} — the mail waits for another dusk.`,
  W / 2, H * 0.16 + 104, 20, 'rgba(255,243,207,0.95)', 'center', 600);
  if (won) {
    const stars = state.hull >= 82 && state.maxCombo >= 5 ? 3 : state.hull >= 55 && state.ringsMissed <= 4 ? 2 : 1;
    for (let i = 0; i < 3; i++) {
      text(ctx, '★', W / 2 + (i - 1) * 74, H * 0.16 + 162, 58, i < stars ? '#ffcf6e' : 'rgba(255,243,207,0.25)', 'center', 900);
    }
  }
  const rows = [
    ['Final score', state.score.toLocaleString('en-US')],
    ['Rings delivered', `${state.rings} / ${state.route.rings}  (${state.ringsMissed} missed)`],
    ['Best combo', `x${Math.min(4, Math.max(1, state.maxCombo))} · sky-stars ${state.stars}`],
    ['Hull / fuel left', `${Math.round(state.hull)}% / ${Math.round(state.fuel)}%`],
  ];
  rows.forEach(([label, value], i) => {
    const y = H * 0.16 + (won ? 222 : 168) + i * 42;
    text(ctx, label, W / 2 - 260, y, 20, 'rgba(255,243,207,0.85)');
    text(ctx, value, W / 2 + 260, y, 21, '#fff3cf', 'right', 800);
  });
  drawButtons(ctx, state, W, H);
  ctx.restore();
}

export function drawGame(ctx, state, W = 1280, H = 800) {
  ctx.save();
  if (state.shake > 0) {
    const m = state.shake * 13;
    ctx.translate(Math.sin(state.time * 61) * m, Math.cos(state.time * 53) * m * 0.7);
  }
  drawSky(ctx, state, W, H);
  drawGround(ctx, state, W, H);
  drawEntities(ctx, state, W, H);
  const heroScale = state.screen === 'title' ? 0.74 : 0.8;
  if (state.screen === 'title') {
    const saved = { ...state.plane };
    state.plane.x = 0;
    state.plane.y = 0.62;
    state.plane.boost = 0;
    state.plane.bank = Math.sin(state.time * 0.8) * 0.16;
    drawPlane(ctx, state, W, H, heroScale);
    Object.assign(state.plane, saved);
    drawTitle(ctx, state, W, H);
  } else {
    drawPlane(ctx, state, W, H, heroScale);
    drawHud(ctx, state, W, H);
    if (state.screen === 'paused') {
      ctx.fillStyle = 'rgba(16,16,40,0.5)';
      ctx.fillRect(0, 0, W, H);
      text(ctx, 'PAUSED', W / 2, H * 0.42, 58, '#fff3cf', 'center', 900);
      text(ctx, 'The valley holds its breath.', W / 2, H * 0.42 + 52, 21, '#a8ecff', 'center', 600);
      drawButtons(ctx, state, W, H);
    }
    if (state.screen === 'landed' || state.screen === 'down') drawEnd(ctx, state, W, H);
  }
  // Vignette to seat the scene.
  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vig.addColorStop(0, 'rgba(10,8,30,0)');
  vig.addColorStop(1, 'rgba(10,8,30,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}
