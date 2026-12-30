// Stone physics: ice friction, curl from the turn put on the handle,
// stone-on-stone collisions, and what sweeping does to a running stone.
// Units are pixels and seconds. A draw-weight stone takes about three
// seconds hack to house, which is the pace the whole game is tuned to.

import { SHEET } from "./config.js";

const ICE_FRICTION = 138;      // px/s^2 of drag on unswept ice
const SWEPT_FRICTION = 0.52;   // sweeping polishes the ice: far less drag
const SWEPT_CURL = 0.32;       // ...and the stone runs straighter
const CURL_RATE = 22;          // sideways pull per unit of turn, as it slows
const RESTITUTION = 0.94;      // granite on granite: lively, not bouncy
const STOP_SPEED = 7;          // below this a stone is at rest

export function releaseSpeed(power) {
  return 118 + power * 6.3;
}

// One integration step for every stone still in play. `sweep` names the
// stone being swept this frame (the thrown stone, while it runs).
// Returns the collisions that happened, for sound and sparks.
export function stepStones(stones, dt, sweepId = null) {
  const hits = [];
  for (const s of stones) {
    if (s.out) continue;
    const speed = Math.hypot(s.vx, s.vy);
    if (speed <= 0) continue;
    const swept = s.id === sweepId;
    // Curl: the turn bends the stone sideways, more as it slows down.
    const grip = Math.max(0, 1 - speed / 720);
    const curl = s.spin * CURL_RATE * grip * (swept ? SWEPT_CURL : 1);
    const px = -s.vy / speed, py = s.vx / speed; // left of travel
    s.vx += px * curl * dt;
    s.vy += py * curl * dt;
    // Friction always opposes travel and can stop the stone dead.
    const drag = ICE_FRICTION * (swept ? SWEPT_FRICTION : 1) * dt;
    const after = Math.max(0, speed - drag);
    if (after < STOP_SPEED && drag > 0) {
      s.vx = 0; s.vy = 0;
    } else {
      const now = Math.hypot(s.vx, s.vy) || 1;
      s.vx *= after / now;
      s.vy *= after / now;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.turn += s.spin * dt * (0.4 + speed / 300); // handle rotation, for show
    if (s.x > SHEET.backX + SHEET.stoneR || s.y < SHEET.top - 6 ||
        s.y > SHEET.bottom + 6 || s.x < SHEET.left - 30) {
      s.out = true; s.vx = 0; s.vy = 0;
    }
  }
  // Collisions: equal masses, so the moving stone gives up the part of
  // its velocity along the line of centres and keeps the rest — a hit
  // stone runs straight, the shooter rolls off to the side.
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      if (a.out || b.out) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = SHEET.stoneR * 2;
      if (d === 0 || d >= min) continue;
      const nx = dx / d, ny = dy / d;
      const push = (min - d) / 2 + 0.01;
      a.x -= nx * push; a.y -= ny * push;
      b.x += nx * push; b.y += ny * push;
      const along = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (along <= 0) continue;
      const impulse = along * (1 + RESTITUTION) / 2;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      // A glancing hit spins both stones a little.
      const glance = ((a.vx - b.vx) * -ny + (a.vy - b.vy) * nx) / 220;
      a.spin += glance * 0.35;
      b.spin -= glance * 0.35;
      a.touched = true; b.touched = true;
      hits.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, force: along });
    }
  }
  return hits;
}

export function allStopped(stones) {
  return stones.every((s) => s.out || (s.vx === 0 && s.vy === 0));
}

// Where a stone thrown like this would run on empty ice: the dotted line
// the player aims with. Same integrator, no other stones, sampled points.
export function predictPath(angle, power, spin) {
  const ghost = {
    id: -1, x: SHEET.hackX, y: SHEET.houseY,
    vx: Math.cos(angle) * releaseSpeed(power),
    vy: Math.sin(angle) * releaseSpeed(power),
    spin, turn: 0, out: false, touched: false,
  };
  const points = [{ x: ghost.x, y: ghost.y }];
  for (let t = 0; t < 7 && !ghost.out; t += 1 / 60) {
    stepStones([ghost], 1 / 60);
    if (Math.round(t * 60) % 4 === 0) points.push({ x: ghost.x, y: ghost.y });
    if (ghost.vx === 0 && ghost.vy === 0) break;
  }
  points.push({ x: ghost.x, y: ghost.y });
  return { points, rest: { x: ghost.x, y: ghost.y }, out: ghost.out };
}

// Power whose unswept stone stops at a given x on the centre line.
// The AI (and the shot-call buttons) think in target spots, not power.
export function powerToStopAt(x) {
  const distance = Math.max(40, x - SHEET.hackX);
  const speed = Math.sqrt(2 * ICE_FRICTION * distance);
  return Math.min(100, Math.max(4, (speed - 118) / 6.3));
}
