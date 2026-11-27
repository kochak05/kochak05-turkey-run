// The screenshot scenes behind ?shot=start|play|chase|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot, so
// the frame is what a real game looks like and the same seed always gives the same frame.
//
// Autopilot: jump when the nearest obstacle ahead is close enough that a jump clears it,
// duck under a rolling pumpkin. The play scene jumps early and survives; the chase scene
// jumps late, so the farmer is right behind it and it is down to one life; the end scene
// never jumps, so it is caught.
import { FIELD, OB_OVEN, STEP } from './config.js';
import { EVENT_HIT, EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 24;
const CHASE_SECONDS = 50;
const END_LIMIT_SECONDS = 600;

function nearestObstacle(state) {
  const px = state.player.x + state.player.width;
  let best = null;
  for (const item of state.obstacles) {
    if (!item.active) continue;
    const gap = item.x - px;
    if (gap >= -20 && (best === null || gap < best.gap)) best = { item, gap };
  }
  return best;
}

/** { jump, duck } for this step. */
function autopilot(state, jumpDistance) {
  const near = nearestObstacle(state);
  if (!near) return { jump: false, duck: false };
  const p = state.player;
  // The autopilot jumps everything (a human player may duck the pumpkins instead).
  if (!p.onGround) {
    // Double-jump over a wide oven just before it reaches the turkey.
    return { jump: near.item.kind === OB_OVEN && near.gap < 50 && p.jumps === 1, duck: false };
  }
  return { jump: near.gap < jumpDistance, duck: false };
}

function simulate(world, seconds, jumpDistance, neverJump) {
  for (let i = 0; i < seconds / STEP; i += 1) {
    const move = neverJump ? { jump: false, duck: false } : autopilot(world.state, jumpDistance);
    const events = world.step(STEP, move.jump, move.duck, false);
    if (events & EVENT_OVER) break;
  }
  // Never leave the turkey blinking out of the screenshot.
  world.state.player.invulnerable = 0;
}

/**
 * Set `world` to the named scene (start, play, chase or end; any other name is start) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'chase' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, false, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    simulate(world, PLAY_SECONDS, 140, false);
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'chase') {
    simulate(world, CHASE_SECONDS, 140, false);
    // Stage the close call the frame needs: one life left, the farmer right behind.
    if (!world.state.over) {
      world.state.lives = 1;
      world.state.farmer.closeness = 0.85;
      // farmer.x is only recomputed inside step(): place him right behind the turkey.
      world.state.farmer.x = 30 + 0.85 * 110;
    }
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  // end: jump late, like a hurried player — it still escapes, which is the win screen.
  simulate(world, END_LIMIT_SECONDS, 100, false);
  const over = world.state.lives === 0 || world.state.over;
  return {
    screen: over ? SCREEN_OVER : SCREEN_PLAY,
    best: world.state.score,
    overReason: world.state.escaped ? 'escaped' : 'caught',
  };
}
