// Bang Es, the gold skip. He does not throw at random: he lists the shots
// a skip would call — draws to spots in the house, guards in front of it,
// take-outs on red stones — simulates each one on a copy of the sheet with
// the real physics, scores where everything comes to rest, and plays the
// best with a human-sized error that shrinks as the match goes on.
// The same search powers the player's DRAW / GUARD / HIT call buttons.

import { SHEET, distToTee, inHouse } from "./config.js";
import { releaseSpeed, stepStones, powerToStopAt } from "./physics.js";

function cloneStones(stones) {
  return stones.filter((s) => !s.out).map((s) => ({ ...s, vx: 0, vy: 0 }));
}

// Value of a resting position for `team`: shot stone is worth most, every
// counting stone next, a guard in front of the house a little, and giving
// the other team shot is the worst thing on the sheet.
function valueOf(stones, team) {
  const foe = team === "red" ? "gold" : "red";
  const counting = stones.filter((s) => !s.out && inHouse(s))
    .sort((a, b) => distToTee(a) - distToTee(b));
  let value = 0;
  if (counting.length) {
    const shotTeam = counting[0].team;
    let n = 0;
    for (const s of counting) {
      if (s.team !== shotTeam) break;
      n++;
    }
    value += (shotTeam === team ? 1 : -1) * (2.2 + n * 1.5);
    value += (shotTeam === team ? 1 : -1) *
      Math.max(0, 1 - distToTee(counting[0]) / SHEET.rings[0]) * 1.2;
  }
  for (const s of stones) {
    if (s.out) continue;
    const sign = s.team === team ? 1 : -1;
    if (inHouse(s)) value += sign * 0.35;
    // A guard: in front of the house, near the centre line.
    if (s.x > SHEET.hogX && s.x < SHEET.houseX - SHEET.rings[0] + 30 &&
        Math.abs(s.y - SHEET.houseY) < 95) value += sign * 0.45;
    void foe;
  }
  return value;
}

function simulate(stones, team, angle, power, spin) {
  const sheet = cloneStones(stones);
  const thrown = {
    id: 999, team, x: SHEET.hackX, y: SHEET.houseY,
    vx: Math.cos(angle) * releaseSpeed(power),
    vy: Math.sin(angle) * releaseSpeed(power),
    spin, turn: 0, out: false, touched: false,
  };
  sheet.push(thrown);
  for (let t = 0; t < 8; t += 1 / 60) {
    stepStones(sheet, 1 / 60);
    if (sheet.every((s) => s.out || (s.vx === 0 && s.vy === 0))) break;
  }
  if (!thrown.out && thrown.x < SHEET.hogX && !thrown.touched) thrown.out = true;
  return sheet;
}

function angleTo(x, y) {
  return Math.atan2(y - SHEET.houseY, x - SHEET.hackX);
}

// Candidate shots for one call. Angles are nudged either side of the
// target so the curl can bring the stone back onto the line.
function candidates(stones, team, call) {
  const list = [];
  const foe = team === "red" ? "gold" : "red";
  const add = (tx, ty, power, spin, label) => {
    for (const nudge of [-0.028, 0, 0.028]) {
      list.push({ angle: angleTo(tx, ty) + nudge, power, spin, call, label });
    }
  };
  if (call === "draw") {
    const spots = [
      [SHEET.houseX, SHEET.houseY], [SHEET.houseX - 34, SHEET.houseY - 30],
      [SHEET.houseX - 34, SHEET.houseY + 30], [SHEET.houseX + 30, SHEET.houseY],
      [SHEET.houseX - 70, SHEET.houseY], [SHEET.houseX, SHEET.houseY - 62],
      [SHEET.houseX, SHEET.houseY + 62],
    ];
    for (const [x, y] of spots) {
      for (const spin of [-1, 1]) {
        add(x, y, powerToStopAt(x) + 1.5, spin, "draw ke button");
      }
    }
  } else if (call === "guard") {
    for (const dy of [-58, 0, 58]) {
      for (const spin of [-0.7, 0.7]) {
        add(SHEET.houseX - SHEET.rings[0] - 62, SHEET.houseY + dy,
          powerToStopAt(SHEET.houseX - SHEET.rings[0] - 62), spin, "guard di depan");
      }
    }
  } else if (call === "hit") {
    const targets = stones.filter((s) => !s.out && s.team === foe &&
      s.x > SHEET.hogX)
      .sort((a, b) => distToTee(a) - distToTee(b)).slice(0, 3);
    for (const t of targets) {
      for (const extra of [16, 26, 38]) {
        for (const spin of [-0.6, 0.6]) {
          add(t.x, t.y, powerToStopAt(t.x) + extra, spin, "take-out!");
        }
      }
    }
    if (!targets.length) return candidates(stones, team, "draw");
  }
  return list;
}

export function bestShot(stones, team, call) {
  let best = null;
  for (const c of candidates(stones, team, call)) {
    const rest = simulate(stones, team, c.angle, c.power, c.spin);
    const value = valueOf(rest, team);
    if (!best || value > best.value) best = { ...c, value };
  }
  return best;
}

// Bang Es picks his own call from the position: take out a red shot stone,
// guard his own, otherwise draw. Last stone with the hammer, he is brave.
export function chooseAiShot(stones, endNo, goldLeft, hammerTeam) {
  const counting = stones.filter((s) => !s.out && inHouse(s))
    .sort((a, b) => distToTee(a) - distToTee(b));
  const shot = counting[0];
  const lastStone = goldLeft === 1;
  let call = "draw";
  if (shot && shot.team === "red" && (lastStone || distToTee(shot) < 95 ||
      counting.filter((s) => s.team === "red").length >= 2)) {
    call = "hit";
  } else if (shot && shot.team === "gold" && goldLeft > 1 &&
             distToTee(shot) < 80) {
    call = "guard";
  } else if (lastStone && hammerTeam === "gold" && shot && shot.team === "red") {
    call = "hit";
  }
  const plan = bestShot(stones, "gold", call);
  // Human error: wide in end 1, tidy by the last end.
  const wobble = Math.max(0.35, 1.15 - endNo * 0.2);
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
  return {
    angle: plan.angle + gauss() * 0.011 * wobble,
    power: Math.min(100, Math.max(6, plan.power + gauss() * 3.4 * wobble)),
    spin: plan.spin,
    call,
    label: plan.label,
  };
}
