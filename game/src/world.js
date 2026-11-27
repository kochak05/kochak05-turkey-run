// The game's rules and state, with no drawing and no browser in it: the turkey, the farmer
// chasing it, scrolling obstacles and pickups, spawning, collisions, score, lives, distance
// and the escape. step() advances one fixed step and returns what happened as bit flags, so
// the caller can react without the world knowing about screens or sound. Nothing here
// allocates after createWorld returns.
import {
  CORN, ESCAPE_METRES, FIELD, LIVES, OBSTACLES, OB_FENCE, OB_HAY, OB_KNIFE, OB_OVEN,
  OB_PUMPKIN, OB_SCARECROW, PICKUP_CORN, PICKUP_FEATHER, PICKUP_GOLD, PLAYER, POOL_SIZE, SCROLL,
} from './config.js';

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_OVER = 4;
export const EVENT_GOLD = 8;
export const EVENT_FEATHER = 16;
export const EVENT_ESCAPED = 32;
export const EVENT_JUMP = 64;
export const EVENT_LAND = 128;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

const OB_KINDS = [OB_FENCE, OB_HAY, OB_PUMPKIN, OB_KNIFE, OB_SCARECROW, OB_OVEN];

export function createWorld(random) {
  const player = {
    x: PLAYER.x, y: FIELD.groundY - PLAYER.height, vy: 0, width: PLAYER.width,
    height: PLAYER.height, jumps: 0, onGround: true, ducking: false, invulnerable: 0,
    runPhase: 0, wasAirborne: false,
  };
  const farmer = { x: 60, closeness: 0 };
  const obstacles = [];
  const pickups = [];
  const particles = [];
  for (let i = 0; i < POOL_SIZE; i += 1) {
    obstacles.push({ active: false, kind: OB_FENCE, x: 0, y: 0, width: 0, height: 0, passed: false });
    pickups.push({ active: false, kind: PICKUP_CORN, x: 0, y: 0, width: 0, height: 0, bob: 0 });
    particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, kind: 0, size: 0 });
  }
  const state = {
    player, farmer, obstacles, pickups, particles,
    score: 0, lives: LIVES, distance: 0, elapsed: 0, speed: SCROLL.base,
    over: false, escaped: false, spawnTimer: 1.1, pickupTimer: 0.7, leafTimer: 0.4,
  };

  function reset() {
    player.y = FIELD.groundY - PLAYER.height;
    player.vy = 0; player.jumps = 0; player.onGround = true; player.ducking = false;
    player.invulnerable = 0; player.runPhase = 0; player.wasAirborne = false;
    player.height = PLAYER.height;
    farmer.x = 60; farmer.closeness = 0;
    for (const o of obstacles) { o.active = false; o.passed = false; }
    for (const p of pickups) p.active = false;
    for (const p of particles) p.active = false;
    state.score = 0; state.lives = LIVES; state.distance = 0; state.elapsed = 0;
    state.speed = SCROLL.base; state.over = false; state.escaped = false;
    state.spawnTimer = 1.1; state.pickupTimer = 0.7; state.leafTimer = 0.4;
  }

  function free(list) {
    for (let i = 0; i < list.length; i += 1) if (!list[i].active) return list[i];
    return null;
  }

  function burst(x, y, kind, count, spread) {
    for (let i = 0; i < count; i += 1) {
      const p = free(particles);
      if (!p) return;
      p.active = true; p.kind = kind; p.x = x; p.y = y;
      p.vx = -state.speed * 0.4 + (random() - 0.5) * spread;
      p.vy = -120 - random() * 160;
      p.life = 0; p.maxLife = 0.5 + random() * 0.5; p.size = 4 + random() * 6;
    }
  }

  function spawnObstacle() {
    const item = free(obstacles);
    if (!item) return;
    // Pick a kind the run has reached, weighted toward the early ones.
    const reached = OB_KINDS.filter((k) => OBSTACLES[k].minDist <= state.distance);
    const kind = reached[Math.floor(random() * reached.length)];
    const spec = OBSTACLES[kind];
    item.active = true; item.kind = kind; item.width = spec.width; item.height = spec.height;
    item.x = FIELD.width + 40 + random() * 120;
    item.y = FIELD.groundY - spec.height;
    item.passed = false;
  }

  function spawnPickup() {
    const roll = random();
    const kind = roll < 0.12 ? PICKUP_FEATHER : roll < 0.3 ? PICKUP_GOLD : PICKUP_CORN;
    // Corn comes in a little arc of three; gold and feathers come alone.
    const count = kind === PICKUP_CORN ? 3 : 1;
    const baseY = FIELD.groundY - 150 - random() * 120;
    for (let i = 0; i < count; i += 1) {
      const item = free(pickups);
      if (!item) return;
      item.active = true; item.kind = kind;
      item.width = CORN.size; item.height = CORN.size;
      item.x = FIELD.width + 40 + i * 44;
      item.y = baseY - Math.sin((i / Math.max(count - 1, 1)) * Math.PI) * 30;
      item.bob = random() * Math.PI * 2;
    }
  }

  /**
   * One fixed step. `jump` is a one-shot press, `duck` is held. With `harmless` set (the
   * title screen's backdrop) things scroll but nothing touches the player and nothing scores.
   */
  function step(dt, jump, duck, harmless) {
    let events = 0;
    if (state.over) return events;
    state.elapsed += dt;
    state.speed = Math.min(SCROLL.max, SCROLL.base + state.distance * SCROLL.perMetre);
    const scroll = state.speed * dt;
    state.distance += scroll / 50;
    player.runPhase += dt * (state.speed / 28);

    // --- player vertical motion ---
    player.ducking = duck && player.onGround;
    player.height = player.ducking ? PLAYER.duckHeight : PLAYER.height;
    if (jump) {
      if (player.onGround) {
        player.vy = -PLAYER.jumpSpeed; player.onGround = false; player.jumps = 1;
        events |= EVENT_JUMP;
      } else if (player.jumps === 1) {
        player.vy = -PLAYER.doubleJumpSpeed; player.jumps = 2;
        events |= EVENT_JUMP;
        burst(player.x + 20, player.y + player.height, 2, 6, 120);
      }
    }
    if (!player.onGround) {
      player.vy += PLAYER.gravity * dt;
      player.y += player.vy * dt;
      if (player.y >= FIELD.groundY - player.height) {
        player.y = FIELD.groundY - player.height;
        player.vy = 0; player.onGround = true; player.jumps = 0;
        if (player.wasAirborne) { events |= EVENT_LAND; player.wasAirborne = false; }
      } else {
        player.wasAirborne = true;
      }
    }
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);

    // --- farmer: closes in after a hit, falls back as the turkey pulls away ---
    const targetCloseness = Math.max(0, (LIVES - state.lives) * 0.35 + (state.lives === 1 ? 0.25 : 0));
    farmer.closeness += (targetCloseness - farmer.closeness) * dt * 0.8;
    farmer.x = 30 + farmer.closeness * 110 + Math.sin(state.elapsed * 9) * 4;

    // --- spawning ---
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      spawnObstacle();
      // Keep obstacles at least a jump's travel apart, so a landing always leaves room
      // for the next jump: ~405-615 px between spawns at any speed.
      state.spawnTimer = (1.35 + random() * 0.7) * (SCROLL.base / state.speed) + 0.15;
    }
    state.pickupTimer -= dt;
    if (state.pickupTimer <= 0) {
      spawnPickup();
      state.pickupTimer = 1.1 + random() * 1.4;
    }
    // Drifting autumn leaves, purely decorative.
    state.leafTimer -= dt;
    if (state.leafTimer <= 0) {
      const p = free(particles);
      if (p) {
        p.active = true; p.kind = 3; p.x = FIELD.width + 20; p.y = 40 + random() * 300;
        p.vx = -60 - random() * 80; p.vy = 30 + random() * 40;
        p.life = 0; p.maxLife = 6; p.size = 5 + random() * 5;
      }
      state.leafTimer = 0.5 + random() * 0.7;
    }

    // --- obstacles scroll, collide, score when passed ---
    for (const item of obstacles) {
      if (!item.active) continue;
      item.x -= scroll;
      if (item.x + item.width < 0) { item.active = false; continue; }
      if (!item.passed && item.x + item.width < player.x) {
        item.passed = true;
        if (!harmless) state.score += 2;
      }
      if (harmless || player.invulnerable > 0) continue;
      // Ducking under a scarecrow's arms is not possible; ducking only helps vs pumpkins.
      const hitBox = { x: player.x + 8, y: player.y + 6, width: player.width - 18, height: player.height - 8 };
      if (item.kind === OB_PUMPKIN && player.ducking) continue;
      if (overlaps(hitBox, item)) {
        item.active = false;
        state.lives -= 1;
        player.invulnerable = PLAYER.invulnerable;
        farmer.closeness = Math.min(1, farmer.closeness + 0.4);
        burst(player.x + 30, player.y + 20, 1, 14, 260);
        events |= EVENT_HIT;
        if (state.lives <= 0) {
          state.over = true; state.escaped = false;
          player.invulnerable = 0; // stop blinking so the caught turkey shows on the end screen
          events |= EVENT_OVER;
          return events;
        }
      }
    }

    // --- pickups scroll and collect ---
    for (const item of pickups) {
      if (!item.active) continue;
      item.x -= scroll;
      item.bob += dt * 4;
      if (item.x + item.width < 0) { item.active = false; continue; }
      if (harmless) continue;
      const box = { x: player.x, y: player.y, width: player.width, height: player.height };
      const pick = { x: item.x - 6, y: item.y - 6, width: item.width + 12, height: item.height + 12 };
      if (!overlaps(box, pick)) continue;
      item.active = false;
      if (item.kind === PICKUP_CORN) { state.score += CORN.points; events |= EVENT_CORN; }
      else if (item.kind === PICKUP_GOLD) { state.score += CORN.goldPoints; events |= EVENT_GOLD; }
      else {
        if (state.lives < LIVES) state.lives += 1;
        state.score += 25; events |= EVENT_FEATHER;
      }
      burst(item.x, item.y, 0, 8, 160);
    }

    // --- particles ---
    for (const p of particles) {
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) { p.active = false; continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 1 || p.kind === 2) p.vy += 500 * dt; // feathers / dust fall back down
      if (p.kind === 3) p.y += Math.sin((p.life + p.x) * 0.05) * 0.4; // leaves flutter
    }

    // --- escape! ---
    if (!harmless && state.distance >= ESCAPE_METRES) {
      state.over = true; state.escaped = true;
      events |= EVENT_ESCAPED;
    }
    return events;
  }

  reset();
  return { state, reset, step };
}
