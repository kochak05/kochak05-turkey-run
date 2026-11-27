// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Sunset parallax (sun, clouds, hills, barn, trees, fence), a running turkey with a
// flapping wing and fanning tail, the farmer chasing from behind, and canvas text for the
// HUD and the panels. Text that holds a number is rebuilt only when the number changes, so
// a frame allocates nothing.
import { FIELD, FONT, LIVES, OB_FENCE, OB_HAY, OB_KNIFE, OB_OVEN, OB_PUMPKIN, OB_SCARECROW, PALETTE, PICKUP_FEATHER, PICKUP_GOLD } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const PANEL = { width: 640, top: 150, line: 32, bottom: 72 };

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('SCORE ');
  const distLabel = cachedLabel('');
  const finalLabel = cachedLabel('Score ');
  const bestLabel = cachedLabel('Best ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `bold ${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }
  function plain(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `bold ${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  // ---- background: sunset, sun, clouds, hills, barn, trees, fence, ground ----
  function drawBackground(state) {
    const g = context.createLinearGradient(0, 0, 0, FIELD.groundY);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(1, PALETTE.skyLow);
    context.fillStyle = g;
    context.fillRect(0, 0, FIELD.width, FIELD.groundY);
    // Sun, low and big.
    context.fillStyle = PALETTE.sun;
    context.beginPath(); context.arc(1020, 250, 74, 0, Math.PI * 2); context.fill();
    context.fillStyle = PALETTE.sunCore;
    context.beginPath(); context.arc(1020, 250, 52, 0, Math.PI * 2); context.fill();
    // Clouds drift slowly with elapsed time.
    context.fillStyle = PALETTE.cloud;
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 340 + state.elapsed * 12) % (FIELD.width + 260)) - 130;
      const cy = 70 + i * 42;
      context.beginPath();
      context.ellipse(cx, cy, 62, 18, 0, 0, Math.PI * 2);
      context.ellipse(cx + 44, cy + 6, 44, 14, 0, 0, Math.PI * 2);
      context.fill();
    }
    // Far hills.
    context.fillStyle = PALETTE.hillFar;
    context.beginPath();
    context.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 80) {
      context.lineTo(x, FIELD.groundY - 90 - Math.sin(x * 0.006 + 1.2) * 46);
    }
    context.lineTo(FIELD.width, FIELD.groundY); context.closePath(); context.fill();
    // Barn, parallax 0.3: it crawls past as distance grows.
    const barnX = FIELD.width - ((state.distance * 15) % (FIELD.width + 500)) + 60;
    drawBarn(barnX, FIELD.groundY - 150);
    // Near hills + trees, parallax 0.6.
    context.fillStyle = PALETTE.hillNear;
    context.beginPath();
    context.moveTo(0, FIELD.groundY);
    for (let x = 0; x <= FIELD.width; x += 80) {
      context.lineTo(x, FIELD.groundY - 34 - Math.sin(x * 0.009 + 4) * 22);
    }
    context.lineTo(FIELD.width, FIELD.groundY); context.closePath(); context.fill();
    for (let i = 0; i < 6; i += 1) {
      const tx = ((i * 263 - state.distance * 30) % (FIELD.width + 200) + FIELD.width + 200) % (FIELD.width + 200) - 100;
      drawTree(tx, FIELD.groundY - 6, 0.8 + (i % 3) * 0.22);
    }
    // Fence posts, full speed.
    context.fillStyle = PALETTE.fence;
    const off = (state.distance * 50) % 96;
    for (let x = -off; x < FIELD.width; x += 96) {
      context.fillRect(x, FIELD.groundY - 52, 8, 52);
      context.fillRect(x + 8, FIELD.groundY - 44, 88, 7);
      context.fillRect(x + 8, FIELD.groundY - 26, 88, 7);
    }
    // Ground.
    context.fillStyle = PALETTE.groundTop;
    context.fillRect(0, FIELD.groundY, FIELD.width, 14);
    context.fillStyle = PALETTE.ground;
    context.fillRect(0, FIELD.groundY + 14, FIELD.width, FIELD.height - FIELD.groundY - 14);
    // Grass tufts scrolling by.
    context.fillStyle = PALETTE.grass;
    const goff = (state.distance * 50) % 70;
    for (let x = -goff; x < FIELD.width; x += 70) {
      context.beginPath();
      context.moveTo(x, FIELD.groundY + 2); context.lineTo(x + 5, FIELD.groundY - 12); context.lineTo(x + 10, FIELD.groundY + 2);
      context.closePath(); context.fill();
    }
  }

  function drawBarn(x, y) {
    context.fillStyle = PALETTE.barn;
    context.fillRect(x, y + 40, 190, 110);
    context.fillStyle = PALETTE.barnRoof;
    context.beginPath();
    context.moveTo(x - 12, y + 46); context.lineTo(x + 95, y - 18); context.lineTo(x + 202, y + 46);
    context.closePath(); context.fill();
    context.strokeStyle = PALETTE.barnTrim; context.lineWidth = 5;
    context.strokeRect(x + 70, y + 82, 50, 68);
    context.beginPath(); context.moveTo(x + 70, y + 82); context.lineTo(x + 120, y + 150);
    context.moveTo(x + 120, y + 82); context.lineTo(x + 70, y + 150); context.stroke();
  }

  function drawTree(x, y, s) {
    context.fillStyle = '#6e4423';
    context.fillRect(x - 5 * s, y - 46 * s, 10 * s, 46 * s);
    context.fillStyle = PALETTE.tree;
    context.beginPath(); context.arc(x, y - 62 * s, 30 * s, 0, Math.PI * 2); context.fill();
    context.fillStyle = PALETTE.treeDark;
    context.beginPath(); context.arc(x - 18 * s, y - 44 * s, 20 * s, 0, Math.PI * 2); context.fill();
    context.beginPath(); context.arc(x + 20 * s, y - 46 * s, 18 * s, 0, Math.PI * 2); context.fill();
  }

  // ---- the farmer, chasing from the left ----
  function drawFarmer(state) {
    const f = state.farmer;
    const x = f.x;
    const y = FIELD.groundY;
    const bob = Math.abs(Math.sin(state.elapsed * 9)) * 6;
    const close = f.closeness;
    // Shadow.
    context.fillStyle = 'rgba(0,0,0,0.25)';
    context.beginPath(); context.ellipse(x + 42, y + 2, 44, 8, 0, 0, Math.PI * 2); context.fill();
    // Legs, running.
    const legSwing = Math.sin(state.elapsed * 9) * 14;
    context.strokeStyle = PALETTE.farmerOveralls; context.lineWidth = 11; context.lineCap = 'round';
    context.beginPath(); context.moveTo(x + 34, y - 52); context.lineTo(x + 34 + legSwing, y - bob * 0.4); context.stroke();
    context.beginPath(); context.moveTo(x + 50, y - 52); context.lineTo(x + 50 - legSwing, y - bob * 0.4); context.stroke();
    // Body: overalls + shirt.
    context.fillStyle = PALETTE.farmerShirt;
    context.fillRect(x + 18, y - 108, 52, 58);
    context.fillStyle = PALETTE.farmerOveralls;
    context.fillRect(x + 24, y - 84, 40, 34);
    // Reaching arm.
    context.strokeStyle = PALETTE.farmerShirt; context.lineWidth = 10;
    context.beginPath(); context.moveTo(x + 62, y - 96); context.lineTo(x + 92 + close * 10, y - 82); context.stroke();
    context.fillStyle = PALETTE.farmerSkin;
    context.beginPath(); context.arc(x + 94 + close * 10, y - 81, 8, 0, Math.PI * 2); context.fill();
    // Head + straw hat.
    context.fillStyle = PALETTE.farmerSkin;
    context.beginPath(); context.arc(x + 44, y - 122, 20, 0, Math.PI * 2); context.fill();
    context.fillStyle = PALETTE.farmerHat;
    context.beginPath(); context.ellipse(x + 44, y - 136, 34, 8, 0, 0, Math.PI * 2); context.fill();
    context.fillRect(x + 28, y - 156, 32, 22);
    // Angry eyes.
    context.fillStyle = PALETTE.eye;
    context.fillRect(x + 50, y - 128, 5, 5);
    context.fillRect(x + 62, y - 128, 5, 5);
    if (close > 0.5) {
      text('!', x + 96, y - 168, 34, PALETTE.danger, 'center');
    }
  }

  // ---- the turkey ----
  function drawTurkey(state) {
    const p = state.player;
    const cx = p.x + p.width / 2;
    const base = p.y + p.height;
    const phase = p.runPhase;
    const airborne = !p.onGround;
    // Shadow.
    const h = Math.max(0, FIELD.groundY - base);
    context.fillStyle = `rgba(0,0,0,${Math.max(0.08, 0.28 - h / 900)})`;
    context.beginPath(); context.ellipse(cx, FIELD.groundY + 4, p.width * 0.42, 7, 0, 0, Math.PI * 2); context.fill();
    if (p.invulnerable > 0 && Math.floor(p.invulnerable * 10) % 2 === 0) return; // blink after a hit
    const duck = p.ducking;
    const squash = duck ? 0.62 : 1;
    // Tail fan.
    for (let i = 0; i < 5; i += 1) {
      const angle = -Math.PI / 2 + (i - 2) * 0.42;
      const len = 52 * squash + (i === 2 ? 8 : 0);
      context.strokeStyle = PALETTE.tail[i];
      context.lineWidth = 13; context.lineCap = 'round';
      context.beginPath();
      context.moveTo(cx - 16, base - 22 * squash);
      context.lineTo(cx - 16 + Math.cos(angle) * len, base - 22 * squash + Math.sin(angle) * len);
      context.stroke();
    }
    // Body.
    context.fillStyle = PALETTE.player;
    context.beginPath();
    context.ellipse(cx + 4, base - 24 * squash, 34, 26 * squash, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.playerDark;
    context.beginPath();
    context.ellipse(cx + 2, base - 14 * squash, 26, 12 * squash, 0, 0, Math.PI * 2);
    context.fill();
    // Wing, flapping harder in the air.
    const flap = airborne ? Math.sin(phase * 2.4) * 0.9 : Math.sin(phase * 1.4) * 0.35;
    context.save();
    context.translate(cx + 2, base - 26 * squash);
    context.rotate(-0.5 - flap * 0.5);
    context.fillStyle = PALETTE.playerDark;
    context.beginPath(); context.ellipse(-6, -4, 24, 11, 0, 0, Math.PI * 2); context.fill();
    context.restore();
    // Legs, running; tucked in the air.
    context.strokeStyle = '#e8a33c'; context.lineWidth = 5; context.lineCap = 'round';
    const swing = airborne ? 10 : Math.sin(phase) * 13;
    context.beginPath(); context.moveTo(cx - 4, base - 6); context.lineTo(cx - 4 + swing, base + 2); context.stroke();
    context.beginPath(); context.moveTo(cx + 12, base - 6); context.lineTo(cx + 12 - swing, base + 2); context.stroke();
    // Head, beak, wattle, eye.
    const hx = cx + 30;
    const hy = base - 52 * squash - (airborne ? 4 : 0);
    context.fillStyle = PALETTE.head;
    context.beginPath(); context.arc(hx, hy, 13, 0, Math.PI * 2); context.fill();
    context.fillStyle = PALETTE.beak;
    context.beginPath(); context.moveTo(hx + 10, hy - 2); context.lineTo(hx + 26, hy + 3); context.lineTo(hx + 10, hy + 7); context.closePath(); context.fill();
    context.fillStyle = PALETTE.wattle;
    context.beginPath(); context.ellipse(hx + 12, hy + 12, 5, 8, 0.3, 0, Math.PI * 2); context.fill();
    context.fillStyle = PALETTE.eye;
    context.beginPath(); context.arc(hx + 4, hy - 3, 2.6, 0, Math.PI * 2); context.fill();
  }

  function drawOven(item) {
    context.fillStyle = PALETTE.oven;
    context.fillRect(item.x, item.y, item.width, item.height);
    context.fillStyle = PALETTE.ovenDoor;
    context.fillRect(item.x + 14, item.y + 34, item.width - 28, item.height - 48);
    // Fire glow in the door.
    context.fillStyle = PALETTE.ovenFire;
    context.beginPath();
    context.moveTo(item.x + 34, item.y + item.height - 16);
    context.quadraticCurveTo(item.x + 52, item.y + 58, item.x + 70, item.y + item.height - 16);
    context.quadraticCurveTo(item.x + 88, item.y + 66, item.x + 106, item.y + item.height - 16);
    context.closePath(); context.fill();
    context.fillStyle = '#22222a';
    context.fillRect(item.x + 8, item.y + 8, item.width - 16, 14);
    context.fillStyle = PALETTE.text;
    context.font = `bold 13px ${FONT}`; context.textAlign = 'center';
    context.fillText('OVEN', item.x + item.width / 2, item.y + 20);
    // Chimney with a wisp of smoke.
    context.fillStyle = PALETTE.oven;
    context.fillRect(item.x + item.width - 34, item.y - 26, 22, 26);
    context.fillStyle = 'rgba(255,255,255,0.55)';
    context.beginPath(); context.arc(item.x + item.width - 22, item.y - 38, 9, 0, Math.PI * 2); context.fill();
  }

  function drawKnife(item) {
    // A carving knife stuck point-down in the dirt, blade up, slightly tilted.
    context.save();
    context.translate(item.x + item.width / 2, item.y + item.height);
    context.rotate(-0.18);
    context.fillStyle = PALETTE.handle;
    context.fillRect(-7, -item.height * 0.28, 14, item.height * 0.28);
    context.fillStyle = PALETTE.knife;
    context.beginPath();
    context.moveTo(-13, -item.height * 0.28);
    context.lineTo(13, -item.height * 0.28);
    context.lineTo(0, -item.height);
    context.closePath(); context.fill();
    context.fillStyle = PALETTE.knifeEdge;
    context.beginPath();
    context.moveTo(-13, -item.height * 0.28); context.lineTo(0, -item.height); context.lineTo(-4, -item.height * 0.3);
    context.closePath(); context.fill();
    context.restore();
    // Glint.
    context.fillStyle = 'rgba(255,255,255,0.8)';
    context.fillRect(item.x + 6, item.y + 10, 4, 18);
  }

  function drawObstacle(item) {
    if (item.kind === OB_OVEN) { drawOven(item); return; }
    if (item.kind === OB_KNIFE) { drawKnife(item); return; }
    if (item.kind === OB_HAY) {
      context.fillStyle = PALETTE.hay;
      context.beginPath(); context.ellipse(item.x + item.width / 2, item.y + item.height / 2, item.width / 2, item.height / 2, 0, 0, Math.PI * 2); context.fill();
      context.strokeStyle = PALETTE.hayDark; context.lineWidth = 3;
      context.beginPath(); context.ellipse(item.x + item.width / 2, item.y + item.height / 2, item.width / 2 - 10, item.height / 2 - 8, 0, 0, Math.PI * 2); context.stroke();
      context.beginPath(); context.ellipse(item.x + item.width / 2, item.y + item.height / 2, item.width / 2 - 22, item.height / 2 - 16, 0, 0, Math.PI * 2); context.stroke();
      return;
    }
    if (item.kind === OB_PUMPKIN) {
      context.fillStyle = PALETTE.pumpkin;
      context.beginPath(); context.ellipse(item.x + item.width / 2, item.y + item.height / 2, item.width / 2, item.height / 2 - 2, 0, 0, Math.PI * 2); context.fill();
      context.strokeStyle = PALETTE.pumpkinDark; context.lineWidth = 3;
      for (const dx of [-14, 0, 14]) {
        context.beginPath(); context.moveTo(item.x + item.width / 2 + dx, item.y + 8);
        context.quadraticCurveTo(item.x + item.width / 2 + dx * 1.4, item.y + item.height / 2, item.x + item.width / 2 + dx, item.y + item.height - 6);
        context.stroke();
      }
      context.fillStyle = PALETTE.grassDark;
      context.fillRect(item.x + item.width / 2 - 3, item.y - 6, 6, 12);
      return;
    }
    if (item.kind === OB_SCARECROW) {
      context.strokeStyle = '#6e4423'; context.lineWidth = 7; context.lineCap = 'round';
      context.beginPath(); context.moveTo(item.x + 28, item.y + item.height); context.lineTo(item.x + 28, item.y + 20); context.stroke();
      context.beginPath(); context.moveTo(item.x + 4, item.y + 44); context.lineTo(item.x + 52, item.y + 44); context.stroke();
      context.fillStyle = '#c96a2e';
      context.beginPath(); context.arc(item.x + 28, item.y + 14, 13, 0, Math.PI * 2); context.fill();
      context.fillStyle = PALETTE.farmerHat;
      context.beginPath(); context.ellipse(item.x + 28, item.y + 4, 22, 6, 0, 0, Math.PI * 2); context.fill();
      context.fillStyle = '#4a6fa5';
      context.fillRect(item.x + 8, item.y + 30, 40, 44);
      return;
    }
    // Fence: two rails and posts.
    context.fillStyle = PALETTE.fence;
    context.fillRect(item.x, item.y + 8, item.width, 10);
    context.fillRect(item.x, item.y + 34, item.width, 10);
    context.fillRect(item.x + 2, item.y, 9, item.height);
    context.fillRect(item.x + item.width - 11, item.y, 9, item.height);
  }

  function drawPickup(item, elapsed) {
    const bobY = Math.sin(item.bob + elapsed * 2) * 4;
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2 + bobY;
    if (item.kind === PICKUP_FEATHER) {
      context.fillStyle = PALETTE.feather;
      context.beginPath(); context.ellipse(cx, cy, 8, 16, 0.5, 0, Math.PI * 2); context.fill();
      context.strokeStyle = '#c9b98a'; context.lineWidth = 2;
      context.beginPath(); context.moveTo(cx - 4, cy + 12); context.lineTo(cx + 5, cy - 12); context.stroke();
      return;
    }
    const gold = item.kind === PICKUP_GOLD;
    context.fillStyle = gold ? PALETTE.gold : PALETTE.corn;
    context.beginPath(); context.ellipse(cx, cy, 11, 17, 0.15, 0, Math.PI * 2); context.fill();
    context.strokeStyle = gold ? '#b8860b' : '#d9a92e'; context.lineWidth = 2;
    for (const dx of [-5, 0, 5]) {
      context.beginPath(); context.moveTo(cx + dx, cy - 13); context.lineTo(cx + dx, cy + 13); context.stroke();
    }
    context.fillStyle = PALETTE.cornHusk;
    context.beginPath(); context.moveTo(cx - 8, cy + 12); context.lineTo(cx - 16, cy + 24); context.lineTo(cx - 2, cy + 16); context.closePath(); context.fill();
    if (gold) {
      context.fillStyle = '#fff8c0';
      context.beginPath(); context.arc(cx - 4, cy - 7, 3, 0, Math.PI * 2); context.fill();
    }
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      if (!p.active) continue;
      const a = 1 - p.life / p.maxLife;
      if (p.kind === 3) {
        context.fillStyle = `rgba(214,120,40,${0.85 * a})`;
        context.beginPath(); context.ellipse(p.x, p.y, p.size, p.size * 0.55, 0.6, 0, Math.PI * 2); context.fill();
      } else if (p.kind === 1) {
        context.fillStyle = `rgba(245,239,224,${a})`;
        context.beginPath(); context.ellipse(p.x, p.y, p.size, p.size * 0.5, 0.8, 0, Math.PI * 2); context.fill();
      } else if (p.kind === 2) {
        context.fillStyle = `rgba(190,150,90,${0.7 * a})`;
        context.beginPath(); context.arc(p.x, p.y, p.size * 0.6, 0, Math.PI * 2); context.fill();
      } else {
        context.fillStyle = `rgba(242,201,76,${a})`;
        context.beginPath(); context.arc(p.x, p.y, p.size * 0.5, 0, Math.PI * 2); context.fill();
      }
    }
  }

  function drawField(state) {
    drawBackground(state);
    for (const item of state.obstacles) if (item.active) drawObstacle(item);
    for (const item of state.pickups) if (item.active) drawPickup(item, state.elapsed);
    drawFarmer(state);
    drawTurkey(state);
    drawParticles(state);
  }

  function drawHud(state, best) {
    context.textBaseline = 'top';
    // Top bar.
    context.fillStyle = 'rgba(43,26,18,0.55)';
    context.fillRect(0, 0, FIELD.width, 64);
    plain(scoreLabel(state.score), 24, 16, 30, PALETTE.text, 'left');
    plain(distLabel(Math.floor(state.distance)) + ' m', FIELD.width / 2, 16, 30, PALETTE.text, 'center');
    // Lives as hearts.
    let hx = FIELD.width - 24;
    for (let life = 0; life < LIVES; life += 1) {
      const x = hx - life * 36;
      context.fillStyle = life < state.lives ? PALETTE.wattle : 'rgba(255,255,255,0.25)';
      context.beginPath();
      context.arc(x - 22, 24, 8, 0, Math.PI * 2);
      context.arc(x - 8, 24, 8, 0, Math.PI * 2);
      context.moveTo(x - 29, 28); context.lineTo(x - 15, 44); context.lineTo(x - 1, 28);
      context.closePath(); context.fill();
    }
    // Distance to escape, bottom bar.
    const pct = Math.min(1, state.distance / 1200);
    context.fillStyle = 'rgba(43,26,18,0.55)';
    context.fillRect(24, FIELD.height - 34, 260, 12);
    context.fillStyle = PALETTE.corn;
    context.fillRect(24, FIELD.height - 34, 260 * pct, 12);
    plain('ESCAPE', 292, FIELD.height - 38, 15, PALETTE.text, 'left');
    plain(bestLabel(best), FIELD.width - 24, FIELD.height - 38, 15, PALETTE.muted, 'right');
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(43,26,18,0.92)';
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.panelEdge; context.lineWidth = 4;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 74, 46, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      plain(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 21, PALETTE.muted, 'center');
    }
    plain(prompt, FIELD.width / 2, y + height - 38, 23, PALETTE.corn, 'center');
  }

  const TITLE_LINES = [
    'The farmer is coming for Thanksgiving dinner.',
    'Outrun him across the farm — 1200 m to freedom.',
    'Jump the fences, hay and the oven. Duck the pumpkins.',
    'Dodge the carving knives. Catch corn, grab feathers.',
    '',
  ];
  const PAUSED_LINES = ['The farmer waits. The oven stays hot.'];
  const OVER_CAUGHT = ['', 'The farmer got his Thanksgiving dinner.'];
  const OVER_ESCAPED = ['', 'You made it past the farm gate — free!'];

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best, overReason) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[4] = bestLabel(best);
      drawPanel('GOBBLE RUN', TITLE_LINES, 'Press Space or click to run!');
      return;
    }
    drawHud(state, best);
    if (screen === SCREEN_PAUSED) drawPanel('Paused', PAUSED_LINES, 'Press P to keep running');
    else if (screen === SCREEN_OVER) {
      if (overReason === 'escaped') {
        OVER_ESCAPED[0] = finalLabel(state.score);
        drawPanel('ESCAPED!', OVER_ESCAPED, 'Press Space or click to run again');
      } else {
        OVER_CAUGHT[0] = finalLabel(state.score);
        drawPanel('Caught for dinner!', OVER_CAUGHT, 'Press Space or click to run again');
      }
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
