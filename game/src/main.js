// Curling Warung Es — match flow and input.
// You skip the red stones against Bang Es and his gold ones: call the shot
// (draw, guard or hit), aim with the mouse, set weight and turn, release,
// then sweep the ice in front of your running stone to stretch it farther
// and straighter. Four ends, four stones each, hammer throws last.

import { SHEET, TEAMS, MATCH, otherTeam, distToTee, inHouse } from "./config.js";
import { releaseSpeed, stepStones, allStopped, predictPath } from "./physics.js";
import { bestShot, chooseAiShot } from "./ai.js";
import { render, BUTTONS } from "./render.js";
import * as sound from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const statusEl = document.getElementById("status");
const shotMode = new URLSearchParams(location.search).get("shot");

let nextId = 1;
function makeStone(team, x, y, extra = {}) {
  return {
    id: nextId++, team, x, y, vx: 0, vy: 0,
    spin: 0, turn: Math.random() * 0.8 - 0.4,
    out: false, touched: false, ...extra,
  };
}

const state = {
  screen: "title",
  stones: [],
  endNo: 1,
  scores: { red: [], gold: [] },
  totals: { red: 0, gold: 0 },
  hammer: "gold", // Bang Es starts with the hammer; you throw first
  turnTeam: "red",
  thrown: { red: 0, gold: 0 },
  aim: { angle: 0, power: 48, spin: 1, call: "draw" },
  aimPath: null,
  sweep: { active: false, stamina: 1, stoneId: null },
  trail: [],
  sparks: [],
  countingIds: [],
  banner: null,
  message: "Selamat datang di Gelora Es Nusantara!",
  subMessage: "Klik MULAI MAIN — kamu tim Merah, Bang Es tim Kuning.",
  muted: false,
  aiAt: 0,
  settleAt: 0,
  aiPlan: null,
  lastThrower: null,
};

function say(message, sub = "") {
  state.message = message;
  state.subMessage = sub;
  statusEl.textContent = `${message} ${sub}`;
}

function refreshAimPath() {
  state.aimPath = predictPath(state.aim.angle, state.aim.power, state.aim.spin);
}

// Ask the same search Bang Es uses what the called shot looks like, then
// let the player bend it: aim, weight and turn are all still theirs.
function applyCall(call) {
  state.aim.call = call;
  const plan = bestShot(state.stones, "red", call);
  if (plan) {
    state.aim.angle = plan.angle;
    state.aim.power = Math.round(plan.power);
    state.aim.spin = plan.spin;
  }
  refreshAimPath();
}

function startMatch() {
  state.stones = [];
  state.endNo = 1;
  state.scores = { red: [], gold: [] };
  state.totals = { red: 0, gold: 0 };
  state.hammer = "gold";
  state.banner = null;
  startEnd();
  say("End 1 — giliranmu lempar duluan, Bang Es pegang hammer.",
    "Pilih DRAW, GUARD, atau HIT, lalu atur bidikan dan tenaga.");
}

function startEnd() {
  state.stones = [];
  state.thrown = { red: 0, gold: 0 };
  state.trail = [];
  state.sparks = [];
  state.countingIds = [];
  state.banner = null;
  state.turnTeam = otherTeam(state.hammer);
  beginTurn();
}

function beginTurn() {
  state.sweep = { active: false, stamina: 1, stoneId: null };
  if (state.turnTeam === "red") {
    state.screen = "aim";
    const counting = state.stones.filter((s) => !s.out && inHouse(s))
      .sort((a, b) => distToTee(a) - distToTee(b));
    const call = counting.length && counting[0].team === "gold" &&
      distToTee(counting[0]) < 90 ? "hit" : "draw";
    applyCall(call);
    const left = MATCH.stonesPerEnd - state.thrown.red;
    say(left === 1
      ? (state.hammer === "red"
        ? "Batu terakhirmu — hammer di tanganmu. Ini lemparan penentu end!"
        : "Batu terakhirmu di end ini. Bikin Bang Es susah.")
      : `Giliranmu. Sisa ${left} batu Merah di end ini.`,
      "Mouse membidik · roda mouse tenaga · A/D putaran · klik/Spasi melempar.");
  } else {
    state.screen = "aiThink";
    state.aiAt = performance.now() + 950;
    say("Bang Es menimbang-nimbang…",
      state.hammer === "gold" && state.thrown.gold === MATCH.stonesPerEnd - 1
        ? "Batu terakhir end ini ada di tangannya — hammer Kuning."
        : "Dia membaca house seperti membaca menu warung.");
  }
}

function throwStone(team, angle, power, spin) {
  const stone = makeStone(team, SHEET.hackX, SHEET.houseY, {
    vx: Math.cos(angle) * releaseSpeed(power),
    vy: Math.sin(angle) * releaseSpeed(power),
    spin,
  });
  state.stones.push(stone);
  state.thrown[team]++;
  state.lastThrower = team;
  state.screen = "sliding";
  state.settleAt = 0;
  state.sweep = { active: false, stamina: 1, stoneId: stone.id };
  sound.ensureAudio();
  sound.release();
  return stone;
}

function playerThrows() {
  if (state.screen !== "aim") return;
  throwStone("red", state.aim.angle, state.aim.power, state.aim.spin);
  say("Batu Merah meluncur!",
    "TAHAN klik atau Spasi untuk menyapu — lebih jauh, lebih lurus.");
}

function aiThrows() {
  const goldLeft = MATCH.stonesPerEnd - state.thrown.gold;
  const plan = chooseAiShot(state.stones, state.endNo, goldLeft, state.hammer);
  state.aiPlan = plan;
  throwStone("gold", plan.angle, plan.power, plan.spin);
  say(`Bang Es melempar: ${plan.label}`,
    plan.call === "hit" ? "Dia mengincar batu Merahmu!"
      : plan.call === "guard" ? "Guard Kuning menutup jalan ke button."
      : "Draw Kuning menuju house.");
}

function scoreEnd() {
  const counting = state.stones.filter((s) => !s.out && inHouse(s))
    .sort((a, b) => distToTee(a) - distToTee(b));
  let scorer = null;
  let points = 0;
  state.countingIds = [];
  if (counting.length) {
    scorer = counting[0].team;
    for (const s of counting) {
      if (s.team !== scorer) break;
      points++;
      state.countingIds.push(s.id);
    }
  }
  state.scores.red[state.endNo - 1] = scorer === "red" ? points : 0;
  state.scores.gold[state.endNo - 1] = scorer === "gold" ? points : 0;
  state.totals.red += scorer === "red" ? points : 0;
  state.totals.gold += scorer === "gold" ? points : 0;
  // The team that scored hands the hammer over; a blank end keeps it.
  if (scorer) state.hammer = otherTeam(scorer);
  return { scorer, points };
}

function finishEnd() {
  const { scorer, points } = scoreEnd();
  const tied = state.totals.red === state.totals.gold;
  if (scorer === "red") sound.scoreBell(points);
  else if (scorer === "gold") sound.sadHorn();
  if (state.endNo >= MATCH.ends && !tied) {
    state.screen = "matchEnd";
    state.banner = null;
    say(state.totals.red > state.totals.gold
      ? "Warung Es juara! Kamu menang."
      : "Bang Es menang kali ini.",
      `Skor akhir MERAH ${state.totals.red} — ${state.totals.gold} KUNING.`);
    return;
  }
  state.screen = "endScore";
  state.banner = {
    title: scorer
      ? `${TEAMS[scorer].name} +${points} POIN`
      : "END KOSONG — 0 POIN",
    sub: state.endNo >= MATCH.ends && tied
      ? "Skor imbang! Satu end tambahan menentukan juara."
      : scorer
        ? `Hammer pindah ke ${TEAMS[state.hammer].name}.`
        : `Hammer tetap di ${TEAMS[state.hammer].name}.`,
  };
  say(state.banner.title, state.banner.sub);
}

function afterStoneStops() {
  const thrownStone = state.stones.find((s) => s.id === state.sweep.stoneId);
  if (thrownStone && !thrownStone.out &&
      thrownStone.x < SHEET.hogX && !thrownStone.touched) {
    thrownStone.out = true;
    say("Batu tidak melewati hog line — dikeluarkan.",
      "Tambah tenaga: guard pun harus melewati garis merah itu.");
  }
  state.sweep.stoneId = null;
  state.sweep.active = false;
  sound.setSlide(0, false);
  const done = state.thrown.red >= MATCH.stonesPerEnd &&
    state.thrown.gold >= MATCH.stonesPerEnd;
  if (done) {
    finishEnd();
    return;
  }
  state.turnTeam = otherTeam(state.lastThrower);
  beginTurn();
}

// ---- input ---------------------------------------------------------------

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * 1280 / rect.width,
    y: (event.clientY - rect.top) * 800 / rect.height,
  };
}

function inButton(p, b) {
  return p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;
}

let holding = false;

canvas.addEventListener("pointermove", (event) => {
  if (state.screen !== "aim") return;
  const p = canvasPoint(event);
  if (p.x > SHEET.hackX + 30 && p.x < SHEET.right && p.y > 90 && p.y < 716) {
    const angle = Math.atan2(p.y - SHEET.houseY, p.x - SHEET.hackX);
    state.aim.angle = Math.max(-0.34, Math.min(0.34, angle));
    refreshAimPath();
  }
});

canvas.addEventListener("wheel", (event) => {
  if (state.screen !== "aim") return;
  event.preventDefault();
  state.aim.power = Math.max(4, Math.min(100,
    state.aim.power + (event.deltaY < 0 ? 2 : -2)));
  refreshAimPath();
}, { passive: false });

canvas.addEventListener("pointerdown", (event) => {
  sound.ensureAudio();
  const p = canvasPoint(event);
  holding = true;
  if (state.screen === "title" && inButton(p, BUTTONS.start)) {
    sound.click();
    startMatch();
  } else if (state.screen === "matchEnd" && inButton(p, BUTTONS.again)) {
    sound.click();
    startMatch();
  } else if (state.screen === "endScore" && inButton(p, BUTTONS.nextEnd)) {
    sound.click();
    state.endNo++;
    startEnd();
    say(`End ${state.endNo} dimulai. Hammer: ${TEAMS[state.hammer].name}.`,
      state.turnTeam === "red"
        ? "Giliranmu lempar duluan."
        : "Bang Es lempar duluan.");
  } else if (state.screen === "aim") {
    if (inButton(p, BUTTONS.callDraw)) { sound.click(); applyCall("draw"); }
    else if (inButton(p, BUTTONS.callGuard)) { sound.click(); applyCall("guard"); }
    else if (inButton(p, BUTTONS.callHit)) { sound.click(); applyCall("hit"); }
    else if (inButton(p, BUTTONS.spinDown)) {
      state.aim.spin = Math.max(-2, Math.round(state.aim.spin) - 1);
      refreshAimPath();
    } else if (inButton(p, BUTTONS.spinUp)) {
      state.aim.spin = Math.min(2, Math.round(state.aim.spin) + 1);
      refreshAimPath();
    } else if (inButton(p, BUTTONS.throwStone) ||
               (p.x < SHEET.right && p.y > 90 && p.y < 716)) {
      playerThrows();
    }
  }
});

window.addEventListener("pointerup", () => { holding = false; });

const keys = new Set();
window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  keys.add(key);
  if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
    event.preventDefault();
  }
  sound.ensureAudio();
  if (key === "m") {
    state.muted = sound.toggleMute();
    return;
  }
  if (key === "r" && state.screen !== "title") {
    startMatch();
    return;
  }
  if (state.screen === "title" && (key === " " || key === "enter")) {
    startMatch();
  } else if (state.screen === "matchEnd" && (key === " " || key === "enter")) {
    startMatch();
  } else if (state.screen === "endScore" && (key === " " || key === "enter")) {
    state.endNo++;
    startEnd();
  } else if (state.screen === "aim") {
    if (key === "1") applyCall("draw");
    else if (key === "2") applyCall("guard");
    else if (key === "3") applyCall("hit");
    else if (key === "a") {
      state.aim.spin = Math.max(-2, Math.round(state.aim.spin) - 1);
      refreshAimPath();
    } else if (key === "d") {
      state.aim.spin = Math.min(2, Math.round(state.aim.spin) + 1);
      refreshAimPath();
    } else if (key === " " || key === "enter") {
      playerThrows();
    }
  }
});
window.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));

// ---- per-frame update ------------------------------------------------------

function update(dt, now) {
  // Held keys nudge the aim smoothly.
  if (state.screen === "aim") {
    let changed = false;
    if (keys.has("arrowleft")) { state.aim.angle -= dt * 0.16; changed = true; }
    if (keys.has("arrowright")) { state.aim.angle += dt * 0.16; changed = true; }
    if (keys.has("arrowup")) { state.aim.power += dt * 34; changed = true; }
    if (keys.has("arrowdown")) { state.aim.power -= dt * 34; changed = true; }
    if (changed) {
      state.aim.angle = Math.max(-0.34, Math.min(0.34, state.aim.angle));
      state.aim.power = Math.max(4, Math.min(100, state.aim.power));
      refreshAimPath();
    }
  }
  if (state.screen === "aiThink" && now >= state.aiAt) aiThrows();

  if (state.screen === "sliding") {
    const running = state.stones.find((s) => s.id === state.sweep.stoneId);
    const speed = running ? Math.hypot(running.vx, running.vy) : 0;
    // Sweeping: the player holds click/Space for a red stone; Bang Es
    // sweeps his own when it starts to die short of the house.
    let wantSweep = false;
    if (running && speed > 40) {
      if (running.team === "red") {
        wantSweep = (holding || keys.has(" ")) && state.sweep.stamina > 0;
      } else {
        wantSweep = speed < 300 && running.x < SHEET.houseX - 40 &&
          state.aiPlan && state.aiPlan.call !== "hit";
      }
    }
    state.sweep.active = wantSweep;
    if (wantSweep && running) {
      if (running.team === "red") {
        state.sweep.stamina = Math.max(0, state.sweep.stamina - dt * 0.30);
      }
      const ang = Math.atan2(running.vy, running.vx);
      state.trail.push({
        x: running.x + Math.cos(ang) * 30,
        y: running.y + Math.sin(ang) * 30,
        ang, a: 1,
      });
      if (Math.random() < dt * 7) sound.sweepSwish();
    }
    sound.setSlide(speed, wantSweep);
    // Two half-steps keep fast take-outs from tunnelling through stones.
    for (let i = 0; i < 2; i++) {
      const hits = stepStones(state.stones, dt / 2,
        wantSweep ? state.sweep.stoneId : null);
      for (const hit of hits) {
        if (hit.force > 60) {
          sound.clack(hit.force);
          state.sparks.push({ x: hit.x, y: hit.y, a: 1 });
          if (hit.force > 300 && !state.banner) {
            state.banner = { title: "TAKE-OUT!", sub: "Batu lawan terpental keluar house" };
            setTimeout(() => { state.banner = null; }, 1400);
          }
        }
      }
    }
    if (allStopped(state.stones)) {
      if (!state.settleAt) state.settleAt = now + 520;
      else if (now >= state.settleAt) afterStoneStops();
    }
  }
  for (const p of state.trail) p.a -= dt * 0.22;
  state.trail = state.trail.filter((p) => p.a > 0);
  for (const spark of state.sparks) spark.a -= dt * 2.2;
  state.sparks = state.sparks.filter((s) => s.a > 0);
}

// ---- screenshot presets (?shot=cover|aim|hit|score) ------------------------
// Real game states, frozen mid-action, so the maker's screenshots show
// actual play: house, both teams' stones, brush trail, end/hammer/score.

function presetTrail(x, y, ang, n) {
  const trail = [];
  for (let i = 0; i < n; i++) {
    trail.push({
      x: x - Math.cos(ang) * i * 17,
      y: y - Math.sin(ang) * i * 17 + Math.sin(i / 2.2) * 7,
      ang, a: 1 - i / (n + 4),
    });
  }
  return trail;
}

function applyShot(name) {
  // End 3 in progress: Merah took 2 in end 1, Kuning 1 in end 2.
  state.scores = { red: [2, 0], gold: [0, 1] };
  state.totals = { red: 2, gold: 1 };
  state.endNo = 3;
  state.hammer = "gold";
  if (name === "aim") {
    state.screen = "aim";
    state.turnTeam = "red";
    state.thrown = { red: 2, gold: 2 };
    state.stones = [
      makeStone("gold", SHEET.houseX - 8, SHEET.houseY - 6),
      makeStone("red", SHEET.houseX - 78, SHEET.houseY + 52),
      makeStone("gold", SHEET.houseX - SHEET.rings[0] - 58, SHEET.houseY - 30),
      makeStone("red", SHEET.houseX + 66, SHEET.houseY - 58),
    ];
    applyCall("hit");
    say("Kuning pegang shot di button. Berani take-out?",
      "Garis titik-titik: jalur batu Merahmu dengan putaran ini.");
  } else if (name === "hit") {
    state.screen = "sliding";
    state.turnTeam = "red";
    state.thrown = { red: 3, gold: 3 };
    const shooter = makeStone("red", SHEET.houseX - 44, SHEET.houseY + 20,
      { vx: 150, vy: 120, spin: 1, touched: true });
    state.stones = [
      makeStone("gold", SHEET.houseX + 52, SHEET.houseY - 42,
        { vx: 260, vy: -150, touched: true }),
      shooter,
      makeStone("red", SHEET.houseX - 70, SHEET.houseY + 66),
      makeStone("gold", SHEET.houseX - SHEET.rings[0] - 54, SHEET.houseY + 44),
      makeStone("gold", SHEET.houseX + 88, SHEET.houseY + 72),
      makeStone("red", SHEET.houseX + 30, SHEET.houseY + 96),
    ];
    // Brooms are up after the hit; the brush trail behind stays.
    state.sweep = { active: false, stamina: 0.55, stoneId: null };
    state.trail = presetTrail(shooter.x, shooter.y, 0.1, 16);
    state.sparks = [{ x: SHEET.houseX + 4, y: SHEET.houseY - 12, a: 0.95 }];
    state.banner = { title: "TAKE-OUT!", sub: "Batu Kuning terpental keluar house" };
    say("TAKE-OUT! Batu Kuning terpental dari button.",
      "Shooter Merah masih berputar di dalam house.");
  } else if (name === "score") {
    // End 2 just finished: Kuning took end 1, Merah answers with 2.
    state.screen = "endScore";
    state.turnTeam = "gold";
    state.thrown = { red: 4, gold: 4 };
    state.endNo = 2;
    state.scores = { red: [0, 2], gold: [1, 0] };
    state.hammer = "gold";
    const a = makeStone("red", SHEET.houseX - 16, SHEET.houseY - 10);
    const b = makeStone("red", SHEET.houseX - 58, SHEET.houseY + 38);
    state.stones = [
      a, b,
      makeStone("gold", SHEET.houseX + 74, SHEET.houseY - 30),
      makeStone("gold", SHEET.houseX - SHEET.rings[0] - 52, SHEET.houseY - 20),
      makeStone("red", SHEET.houseX + 96, SHEET.houseY + 84),
      makeStone("gold", SHEET.houseX + 118, SHEET.houseY + 40),
    ];
    state.countingIds = [a.id, b.id];
    state.banner = {
      title: "MERAH +2 POIN",
      sub: "Hammer pindah ke KUNING.",
    };
    say("MERAH +2 POIN — dua batu terdekat ke button.",
      "Hammer pindah ke Kuning untuk end berikutnya.");
  } else {
    // cover: mid-end, your stone running with the brooms down.
    state.screen = "sliding";
    state.turnTeam = "red";
    state.thrown = { red: 3, gold: 2 };
    const running = makeStone("red", 540, 342,
      { vx: 330, vy: 26, spin: 1, touched: false });
    state.stones = [
      makeStone("gold", SHEET.houseX - 14, SHEET.houseY - 20),
      makeStone("red", SHEET.houseX - 82, SHEET.houseY + 48),
      makeStone("gold", SHEET.houseX - SHEET.rings[0] - 24, SHEET.houseY + 58),
      makeStone("red", SHEET.houseX + 58, SHEET.houseY - 72),
      makeStone("gold", SHEET.houseX + 92, SHEET.houseY + 58),
      running,
    ];
    state.sweep = { active: true, stamina: 0.72, stoneId: running.id };
    state.trail = presetTrail(running.x, running.y, 0.06, 18);
    state.aim = { angle: 0, power: 52, spin: 1, call: "draw" };
    say("SAPU! SAPU! Batu Merah meluncur ke house…",
      "Sapuan bikin batu lebih jauh dan lebih lurus. Kuning pegang shot.");
  }
}

if (shotMode) {
  applyShot(shotMode);
} else {
  // A quiet house behind the title, so the rink is visible at once.
  state.stones = [
    makeStone("gold", SHEET.houseX - 20, SHEET.houseY - 24),
    makeStone("red", SHEET.houseX - 76, SHEET.houseY + 44),
    makeStone("red", SHEET.houseX + 54, SHEET.houseY + 62),
    makeStone("gold", SHEET.houseX - SHEET.rings[0] - 56, SHEET.houseY - 16),
  ];
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotMode) update(dt, now);
  render(ctx, state, shotMode ? 1200 : now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
