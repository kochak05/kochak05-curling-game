// Drawing the rink from above: pebbled ice, the house rings, granite
// stones with coloured handles, the polished brush trail a sweeping broom
// leaves, and a scoreboard that always shows the end, the hammer and the
// score. Everything is canvas shapes — no images, no fonts to load.

import { VIEW, SHEET, TEAMS, MATCH, weightFor, distToTee } from "./config.js";

const PANEL_X = 972;
const FONT = "'Segoe UI', system-ui, -apple-system, sans-serif";

// Clickable rectangles, shared with main.js for hit-testing.
export const BUTTONS = {
  callDraw: { x: PANEL_X + 16, y: 470, w: 82, h: 40, label: "DRAW" },
  callGuard: { x: PANEL_X + 106, y: 470, w: 82, h: 40, label: "GUARD" },
  callHit: { x: PANEL_X + 196, y: 470, w: 66, h: 40, label: "HIT" },
  spinDown: { x: PANEL_X + 16, y: 414, w: 44, h: 36, label: "◀" },
  spinUp: { x: PANEL_X + 218, y: 414, w: 44, h: 36, label: "▶" },
  throwStone: { x: PANEL_X + 16, y: 522, w: 246, h: 54, label: "LEMPAR BATU" },
  start: { x: 404, y: 548, w: 300, h: 62, label: "MULAI MAIN" },
  again: { x: 404, y: 548, w: 300, h: 62, label: "MAIN LAGI" },
  nextEnd: { x: 228, y: 470, w: 300, h: 58, label: "END BERIKUTNYA" },
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function text(ctx, str, x, y, size, color, align = "left", weight = 700) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
}

function drawArena(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, "#123a52");
  g.addColorStop(1, "#0a2436");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // A quiet crowd of dots along the top boards.
  for (let i = 0; i < 90; i++) {
    const x = 24 + ((i * 137) % 1230);
    const y = 8 + ((i * 53) % 20);
    ctx.fillStyle = ["#e8b04b", "#d96b4b", "#7fb3c8", "#e8e3d5"][i % 4];
    ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t / 300 + i);
    ctx.beginPath();
    ctx.arc(x, y, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawHeader(ctx, s) {
  text(ctx, "CURLING WARUNG ES", 56, 48, 34, "#ffffff");
  text(ctx, "Gelora Es Nusantara · Merah vs Kuning", 58, 76, 15, "#a9c9d8", "left", 600);
  // End pill
  rr(ctx, 520, 28, 150, 48, 24);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  text(ctx, `END ${Math.min(s.endNo, MATCH.ends)} / ${MATCH.ends}`, 595, 53, 22, "#123a52", "center", 800);
  // Hammer pill: who throws the last stone of the end.
  const hammer = TEAMS[s.hammer];
  rr(ctx, 686, 28, 266, 48, 24);
  ctx.fillStyle = hammer.stone;
  ctx.fill();
  text(ctx, `HAMMER: ${hammer.name}`, 819, 53, 20, hammer.ink, "center", 800);
  // Big score
  text(ctx, `${s.totals.red}`, 1010, 46, 40, TEAMS.red.stone, "center", 900);
  text(ctx, "—", 1052, 46, 30, "#ffffff", "center", 800);
  text(ctx, `${s.totals.gold}`, 1094, 46, 40, TEAMS.gold.stone, "center", 900);
  text(ctx, "SKOR", 1052, 78, 13, "#a9c9d8", "center", 700);
  text(ctx, s.muted ? "SUARA MATI (M)" : "SUARA (M)", 1188, 52, 13, "#a9c9d8", "center", 700);
}

function drawIce(ctx, s) {
  // Boards with a batik-ish dotted trim, then the pebbled sheet.
  rr(ctx, SHEET.left - 14, SHEET.top - 14,
    SHEET.right - SHEET.left + 28, SHEET.bottom - SHEET.top + 28, 26);
  ctx.fillStyle = "#7a3b1e";
  ctx.fill();
  ctx.fillStyle = "#e8b04b";
  for (let x = SHEET.left - 4; x < SHEET.right + 8; x += 26) {
    for (const y of [SHEET.top - 8, SHEET.bottom + 8]) {
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const ice = ctx.createLinearGradient(SHEET.left, 0, SHEET.right, 0);
  ice.addColorStop(0, "#eaf6fb");
  ice.addColorStop(0.55, "#dceef7");
  ice.addColorStop(1, "#eef8fc");
  rr(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left,
    SHEET.bottom - SHEET.top, 18);
  ctx.fillStyle = ice;
  ctx.fill();
  ctx.save();
  ctx.clip();
  // Pebble speckle, fixed pattern so the ice does not shimmer.
  ctx.fillStyle = "rgba(120,170,200,0.20)";
  for (let i = 0; i < 420; i++) {
    const x = SHEET.left + ((i * 211) % (SHEET.right - SHEET.left));
    const y = SHEET.top + ((i * 149) % (SHEET.bottom - SHEET.top));
    ctx.fillRect(x, y, 2.4, 2.4);
  }
  // Centre line and tee line.
  ctx.strokeStyle = "rgba(70,120,160,0.45)";
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(SHEET.left, SHEET.houseY);
  ctx.lineTo(SHEET.right, SHEET.houseY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(SHEET.houseX, SHEET.top);
  ctx.lineTo(SHEET.houseX, SHEET.bottom);
  ctx.stroke();
  // Hog line and back line.
  ctx.strokeStyle = "#c0392b";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(SHEET.hogX, SHEET.top);
  ctx.lineTo(SHEET.hogX, SHEET.bottom);
  ctx.stroke();
  ctx.strokeStyle = "rgba(70,120,160,0.7)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(SHEET.backX, SHEET.top);
  ctx.lineTo(SHEET.backX, SHEET.bottom);
  ctx.stroke();
  text(ctx, "HOG LINE", SHEET.hogX, SHEET.top + 18, 13, "#c0392b", "center", 800);
  text(ctx, "BACK LINE", SHEET.backX - 6, SHEET.top + 18, 12, "#4678a0", "right", 800);
  // The house: blue, white, red, white button.
  const ringColors = ["#2f6fb2", "#ffffff", "#d64545", "#ffffff"];
  SHEET.rings.forEach((r, i) => {
    ctx.beginPath();
    ctx.arc(SHEET.houseX, SHEET.houseY, r, 0, Math.PI * 2);
    ctx.fillStyle = ringColors[i];
    ctx.fill();
    ctx.strokeStyle = "rgba(30,70,100,0.35)";
    ctx.lineWidth = 2;
    ctx.stroke();
  });
  ctx.beginPath();
  ctx.arc(SHEET.houseX, SHEET.houseY, 7, 0, Math.PI * 2);
  ctx.fillStyle = "#123a52";
  ctx.fill();
  text(ctx, "12ft", SHEET.houseX, SHEET.houseY - SHEET.rings[0] + 16, 13, "#ffffff", "center", 800);
  text(ctx, "BUTTON", SHEET.houseX, SHEET.houseY + 58, 12, "#8f2b2b", "center", 800);
  // Hack: two footholds where the thrower starts.
  ctx.fillStyle = "#33424e";
  rr(ctx, SHEET.hackX - 26, SHEET.houseY - 34, 14, 30, 5); ctx.fill();
  rr(ctx, SHEET.hackX - 26, SHEET.houseY + 6, 14, 30, 5); ctx.fill();
  text(ctx, "HACK", SHEET.hackX - 18, SHEET.houseY + 62, 12, "#4678a0", "center", 800);
  // The far house, faded under the ice at the hack end — a real sheet
  // has a house at each end, and this one is only for show.
  ctx.globalAlpha = 0.14;
  [118, 86, 54, 26].forEach((r, i) => {
    ctx.beginPath();
    ctx.arc(150, SHEET.houseY, r, 0, Math.PI * 2);
    ctx.fillStyle = ["#2f6fb2", "#ffffff", "#d64545", "#ffffff"][i];
    ctx.fill();
  });
  ctx.globalAlpha = 1;
  // Warung banners painted under the ice along both boards.
  ctx.globalAlpha = 0.20;
  text(ctx, "ES TEH · GORENGAN · KOPI TUBRUK", 330, SHEET.top + 36, 23, "#17506e", "center", 900);
  text(ctx, "WARUNG ES — BUKA SAMPAI END TERAKHIR", 340, SHEET.bottom - 34, 22, "#17506e", "center", 900);
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawBrushTrail(ctx, s) {
  // The polished streak the brooms leave: two bright scrubbed lines in
  // front of where the stone ran, fading behind it, with ice sparkles.
  for (const p of s.trail) {
    for (const side of [-13, 13]) {
      const ox = -Math.sin(p.ang) * side;
      const oy = Math.cos(p.ang) * side;
      ctx.globalAlpha = p.a * 0.75;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.ellipse(p.x + ox, p.y + oy, 24, 8, p.ang, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = p.a * 0.5;
      ctx.strokeStyle = "#7fb3c8";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.globalAlpha = p.a * 0.9;
    ctx.fillStyle = "#bfe6f5";
    ctx.beginPath();
    ctx.arc(p.x + Math.sin(p.a * 40) * 16, p.y + Math.cos(p.a * 34) * 14,
      2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawStone(ctx, stone, glow = false) {
  const team = TEAMS[stone.team];
  const r = SHEET.stoneR;
  if (glow) {
    ctx.beginPath();
    ctx.arc(stone.x, stone.y, r + 9, 0, Math.PI * 2);
    ctx.strokeStyle = "#ffd94d";
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(stone.x + 3, stone.y + 5, r, r * 0.92, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(20,50,70,0.28)";
  ctx.fill();
  const body = ctx.createRadialGradient(
    stone.x - 6, stone.y - 7, 3, stone.x, stone.y, r);
  body.addColorStop(0, "#9fb2bd");
  body.addColorStop(0.7, "#5d707c");
  body.addColorStop(1, "#39474f");
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, r, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.strokeStyle = "#26333b";
  ctx.lineWidth = 2;
  ctx.stroke();
  // Coloured top and the handle, turned by the stone's rotation.
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, r * 0.72, 0, Math.PI * 2);
  ctx.fillStyle = team.stone;
  ctx.fill();
  ctx.strokeStyle = team.stoneDark;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.save();
  ctx.translate(stone.x, stone.y);
  ctx.rotate(stone.turn || 0);
  rr(ctx, -11, -4, 22, 8, 4);
  ctx.fillStyle = team.handle;
  ctx.fill();
  ctx.strokeStyle = team.stoneDark;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(stone.x - 6, stone.y - 8, 4, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.fill();
}

function drawBroom(ctx, x, y, ang, phase, color) {
  // One sweeper seen from above: head, shoulders, and a broom scrubbing
  // the ice in front of the stone, swinging side to side.
  const swing = Math.sin(phase) * 15;
  const fx = x + Math.cos(ang) * 42 - Math.sin(ang) * swing;
  const fy = y + Math.sin(ang) * 42 + Math.cos(ang) * swing;
  // Shoulders first, so the sweeper reads as a person, not a signpost.
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.beginPath();
  ctx.ellipse(-4, 0, 17, 13, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.3)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  // Broom handle, held out in front.
  ctx.strokeStyle = "#8a5a2b";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x + Math.cos(ang) * 8, y + Math.sin(ang) * 8);
  ctx.lineTo(fx, fy);
  ctx.stroke();
  ctx.lineCap = "butt";
  // Broom head across the line of travel, bristles on the ice.
  ctx.save();
  ctx.translate(fx, fy);
  ctx.rotate(ang + Math.PI / 2);
  rr(ctx, -27, -8, 54, 16, 7);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.4)";
  ctx.lineWidth = 2;
  ctx.stroke();
  rr(ctx, -27, -3, 54, 6, 3);
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.fill();
  ctx.strokeStyle = "#f5e6c4";
  ctx.lineWidth = 2.5;
  for (let i = -23; i <= 23; i += 5.5) {
    ctx.beginPath();
    ctx.moveTo(i, 8);
    ctx.lineTo(i, 15);
    ctx.stroke();
  }
  ctx.restore();
  // Sweeper's head, team cap worn backwards over the shoulders.
  ctx.beginPath();
  ctx.arc(x, y, 10, 0, Math.PI * 2);
  ctx.fillStyle = "#e8b58a";
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.25)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y, 10, ang + Math.PI - 1.25, ang + Math.PI + 1.25);
  ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fillStyle = "#123a52";
  ctx.fill();
}

function drawAim(ctx, s) {
  if (!s.aimPath) return;
  const { points, rest, out } = s.aimPath;
  points.forEach((p, i) => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = i < 4 ? "rgba(217,43,43,0.9)" : "rgba(18,58,82,0.75)";
    ctx.fill();
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  });
  // Ghost of where the stone would rest on empty ice.
  ctx.beginPath();
  ctx.arc(rest.x, rest.y, SHEET.stoneR, 0, Math.PI * 2);
  ctx.strokeStyle = out ? "#c0392b" : "#123a52";
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 5]);
  ctx.stroke();
  ctx.setLineDash([]);
  const labelX = Math.max(120, Math.min(SHEET.right - 70, rest.x));
  rr(ctx, labelX - 62, rest.y - 48, 124, 24, 12);
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.fill();
  text(ctx, out ? "KELUAR!" : "berhenti di sini", labelX, rest.y - 36,
    14, out ? "#c0392b" : "#123a52", "center", 800);
}

function drawButton(ctx, b, active, enabled = true) {
  rr(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fillStyle = !enabled ? "#5b7180" : active ? "#e8b04b" : "#ffffff";
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.3)";
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2,
    b.h > 48 ? 22 : 17, !enabled ? "#d5dee4" : "#123a52", "center", 900);
}

function drawPanel(ctx, s) {
  rr(ctx, PANEL_X, 104, 252, 596, 18);
  ctx.fillStyle = "#fdf6e3";
  ctx.fill();
  ctx.strokeStyle = "#c9a86a";
  ctx.lineWidth = 3;
  ctx.stroke();
  const x = PANEL_X + 16;
  text(ctx, "PAPAN SKOR", x, 130, 19, "#7a3b1e", "left", 900);
  // Per-end table: team, ends 1-4, total — all inside the panel, with
  // an "H" badge on the team holding the hammer.
  const colW = 26;
  const colX = (e) => x + 104 + e * colW;
  text(ctx, "END", x + 40, 158, 11, "#8a6d3b", "center", 800);
  for (let e = 0; e < MATCH.ends; e++) {
    text(ctx, `${e + 1}`, colX(e), 158, 13, "#8a6d3b", "center", 800);
  }
  text(ctx, "TOT", x + 212, 158, 11, "#8a6d3b", "center", 800);
  ["red", "gold"].forEach((id, row) => {
    const y = 186 + row * 38;
    const team = TEAMS[id];
    ctx.beginPath();
    ctx.arc(x + 11, y, 11, 0, Math.PI * 2);
    ctx.fillStyle = team.stone;
    ctx.fill();
    text(ctx, team.name, x + 25, y, 13, "#33302a", "left", 900);
    if (s.hammer === id) {
      ctx.beginPath();
      ctx.arc(x + 86, y, 8.5, 0, Math.PI * 2);
      ctx.fillStyle = "#123a52";
      ctx.fill();
      text(ctx, "H", x + 86, y + 0.5, 10.5, "#ffd94d", "center", 900);
    }
    for (let e = 0; e < MATCH.ends; e++) {
      const v = s.scores[id][e];
      text(ctx, v === undefined ? "·" : `${v}`,
        colX(e), y, 17, "#33302a", "center", 800);
    }
    text(ctx, `${s.totals[id]}`, x + 212, y, 20,
      team.stoneDark, "center", 900);
  });
  text(ctx, "H = hammer (lempar terakhir)", x, 240, 11.5, "#8a6d3b", "left", 700);
  // Stones left this end, as little handles in a tray.
  text(ctx, "BATU TERSISA", x, 268, 13, "#8a6d3b", "left", 800);
  ["red", "gold"].forEach((id, row) => {
    const y = 292 + row * 30;
    const left = MATCH.stonesPerEnd - s.thrown[id];
    text(ctx, TEAMS[id].name, x, y, 13, "#33302a", "left", 800);
    for (let i = 0; i < MATCH.stonesPerEnd; i++) {
      ctx.beginPath();
      ctx.arc(x + 86 + i * 34, y, 12, 0, Math.PI * 2);
      ctx.fillStyle = i < left ? TEAMS[id].stone : "#ddd3ba";
      ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,0.25)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  });
  // Whose throw, and the called shot.
  const turn = TEAMS[s.turnTeam];
  rr(ctx, x, 340, 220, 40, 12);
  ctx.fillStyle = turn.stone;
  ctx.fill();
  text(ctx, s.screen === "aim" ? `GILIRANMU · ${s.aim.call.toUpperCase()}`
    : s.screen === "sliding" ? "BATU MELUNCUR… SAPU!"
    : s.screen === "aiThink" ? "BANG ES MIKIR…"
    : `GILIRAN ${turn.name}`,
    x + 110, 361, 16, turn.ink, "center", 900);
  // Spin selector.
  text(ctx, "PUTARAN (curl)", x, 398, 13, "#8a6d3b", "left", 800);
  drawButton(ctx, BUTTONS.spinDown, false, s.screen === "aim");
  drawButton(ctx, BUTTONS.spinUp, false, s.screen === "aim");
  for (let i = -2; i <= 2; i++) {
    const cx = PANEL_X + 126 + i * 29;
    ctx.beginPath();
    ctx.arc(cx, 432, i === Math.round(s.aim.spin) ? 13 : 8, 0, Math.PI * 2);
    ctx.fillStyle = i === Math.round(s.aim.spin) ? "#d92b2b" : "#cbbd97";
    ctx.fill();
  }
  text(ctx, s.aim.spin < 0 ? "◀ melengkung ke atas"
    : s.aim.spin > 0 ? "melengkung ke bawah ▶" : "lurus tanpa putaran",
    PANEL_X + 126, 458, 12.5, "#6b5a33", "center", 700);
  // Shot calls.
  drawButton(ctx, BUTTONS.callDraw, s.aim.call === "draw", s.screen === "aim");
  drawButton(ctx, BUTTONS.callGuard, s.aim.call === "guard", s.screen === "aim");
  drawButton(ctx, BUTTONS.callHit, s.aim.call === "hit", s.screen === "aim");
  // Power meter with its weight bands.
  const meterY = 596, meterW = 220;
  const bands = [
    [0, 34, "#7fb3c8", "GUARD"], [34, 58, "#58a05c", "DRAW"],
    [58, 78, "#e8b04b", "HIT"], [78, 100, "#d64545", "PEEL"],
  ];
  for (const [from, to, color, label] of bands) {
    ctx.fillStyle = color;
    ctx.fillRect(x + meterW * from / 100, meterY, meterW * (to - from) / 100, 22);
    text(ctx, label, x + meterW * (from + to) / 200, meterY + 11, 10.5,
      "#ffffff", "center", 900);
  }
  const px = x + meterW * s.aim.power / 100;
  ctx.fillStyle = "#123a52";
  ctx.beginPath();
  ctx.moveTo(px, meterY - 12);
  ctx.lineTo(px - 8, meterY - 24);
  ctx.lineTo(px + 8, meterY - 24);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(px - 2, meterY - 4, 4, 30);
  const w = weightFor(s.aim.power);
  text(ctx, `TENAGA ${Math.round(s.aim.power)} · ${w.label} — ${w.hint}`,
    x + 110, meterY + 38, 13, "#33302a", "center", 800);
  drawButton(ctx, BUTTONS.throwStone, false, s.screen === "aim");
  // Sweep stamina replaces the throw hint while a stone runs.
  if (s.screen === "sliding") {
    text(ctx, "TENAGA SAPU", x, 650, 12, "#8a6d3b", "left", 800);
    rr(ctx, x, 662, 220, 16, 8);
    ctx.fillStyle = "#e3d7b8";
    ctx.fill();
    rr(ctx, x, 662, 220 * Math.max(0, s.sweep.stamina), 16, 8);
    ctx.fillStyle = s.sweep.active ? "#58a05c" : "#a9c9d8";
    ctx.fill();
  } else {
    text(ctx, "Mouse: bidik · roda: tenaga", x + 110, 652, 12.5, "#6b5a33", "center", 700);
    text(ctx, "←→ bidik · ↑↓ tenaga · A/D putaran", x + 110, 672, 12.5, "#6b5a33", "center", 700);
  }
}

function drawMessage(ctx, s) {
  rr(ctx, 56, 716, 896, 62, 16);
  ctx.fillStyle = "rgba(253,246,227,0.96)";
  ctx.fill();
  text(ctx, s.message, 80, 740, 20, "#33302a", "left", 800);
  text(ctx, s.subMessage, 80, 764, 14.5, "#6b5a33", "left", 600);
  rr(ctx, PANEL_X, 716, 252, 62, 16);
  ctx.fillStyle = "rgba(18,58,82,0.9)";
  ctx.fill();
  text(ctx, "TAHAN klik / Spasi = SAPU", PANEL_X + 126, 738, 14.5, "#ffffff", "center", 800);
  text(ctx, "sapuan: lebih jauh, lebih lurus", PANEL_X + 126, 760, 12.5, "#a9c9d8", "center", 600);
}

function drawBanner(ctx, s) {
  if (!s.banner) return;
  rr(ctx, 170, 132, 470, 104, 20);
  ctx.fillStyle = "rgba(18,58,82,0.94)";
  ctx.fill();
  ctx.strokeStyle = "#e8b04b";
  ctx.lineWidth = 4;
  ctx.stroke();
  text(ctx, s.banner.title, 405, 172, 34, "#ffffff", "center", 900);
  text(ctx, s.banner.sub, 405, 208, 16, "#ffd94d", "center", 700);
}

function drawOverlay(ctx, s) {
  if (s.screen !== "title" && s.screen !== "matchEnd" && s.screen !== "endScore") return;
  ctx.fillStyle = "rgba(8,30,44,0.38)";
  ctx.fillRect(0, 92, 968, 620);
  // The end-score card sits left so the house and its counting stones
  // stay in view; title and match-end cards take the middle.
  const card = s.screen === "endScore"
    ? { x: 150, y: 216, w: 456, h: 330, cx: 378 }
    : { x: 254, y: 196, w: 500, h: 430, cx: 504 };
  rr(ctx, card.x, card.y, card.w, card.h, 24);
  ctx.fillStyle = "#fdf6e3";
  ctx.fill();
  ctx.strokeStyle = "#c9a86a";
  ctx.lineWidth = 4;
  ctx.stroke();
  if (s.screen === "title") {
    text(ctx, "CURLING", 504, 252, 44, "#123a52", "center", 900);
    text(ctx, "WARUNG ES", 504, 300, 44, "#d92b2b", "center", 900);
    const lines = [
      "Kamu tim MERAH. Bang Es tim KUNING.",
      "4 end · 4 batu tiap end · hammer = lemparan terakhir.",
      "Batu terdekat ke button yang dapat poin —",
      "sebanyak batu yang lebih dekat dari lawan.",
      "",
      "Bidik mouse, atur TENAGA + PUTARAN,",
      "klik / Spasi untuk melempar, lalu TAHAN",
      "untuk menyapu: batu meluncur lebih jauh",
      "dan lebih lurus. Draw, guard, atau take-out?",
    ];
    lines.forEach((line, i) =>
      text(ctx, line, 504, 348 + i * 24, 16.5, "#33302a", "center", 600));
    drawButton(ctx, BUTTONS.start, true);
  } else if (s.screen === "endScore") {
    text(ctx, s.banner ? s.banner.title : "END SELESAI", card.cx, 272, 36, "#123a52", "center", 900);
    text(ctx, s.banner ? s.banner.sub : "", card.cx, 314, 18, "#7a3b1e", "center", 800);
    text(ctx, `MERAH ${s.totals.red}  —  ${s.totals.gold} KUNING`,
      card.cx, 368, 32, "#33302a", "center", 900);
    text(ctx, `Hammer berikutnya: ${TEAMS[s.hammer].name}`,
      card.cx, 410, 17, "#6b5a33", "center", 700);
    text(ctx, "Batu penghitung berlingkar emas di house →",
      card.cx, 440, 14.5, "#6b5a33", "center", 600);
    drawButton(ctx, BUTTONS.nextEnd, true);
  } else {
    const won = s.totals.red > s.totals.gold;
    text(ctx, won ? "KAMU MENANG!" : "BANG ES MENANG", 504, 268, 40,
      won ? "#b8860b" : "#123a52", "center", 900);
    text(ctx, `MERAH ${s.totals.red}  —  ${s.totals.gold} KUNING`,
      504, 330, 38, "#33302a", "center", 900);
    text(ctx, won
      ? "Warung Es juara Gelora Es Nusantara!"
      : "Es teh gratis buat Bang Es. Coba lagi?",
      504, 384, 18, "#6b5a33", "center", 700);
    text(ctx, "Draw yang sabar, guard yang tepat,",
      504, 432, 15.5, "#6b5a33", "center", 600);
    text(ctx, "dan sapuan di saat yang menentukan.",
      504, 456, 15.5, "#6b5a33", "center", 600);
    drawButton(ctx, BUTTONS.again, true);
  }
}

export function render(ctx, s, t) {
  drawArena(ctx, t);
  drawHeader(ctx, s);
  drawIce(ctx, s);
  drawBrushTrail(ctx, s);
  if (s.screen === "aim") drawAim(ctx, s);
  // The stone about to be thrown waits on the hack.
  if (s.screen === "aim" || s.screen === "aiThink") {
    drawStone(ctx, {
      team: s.turnTeam, x: SHEET.hackX, y: SHEET.houseY,
      turn: s.aim.spin * 0.5,
    });
  }
  const counting = new Set(s.countingIds || []);
  const sorted = [...s.stones].filter((st) => !st.out)
    .sort((a, b) => a.y - b.y);
  for (const stone of sorted) drawStone(ctx, stone, counting.has(stone.id));
  // Brooms beside the running stone.
  const running = s.stones.find((st) => st.id === s.sweep.stoneId && !st.out &&
    (st.vx !== 0 || st.vy !== 0));
  if (running) {
    const ang = Math.atan2(running.vy, running.vx);
    const side = 50;
    const color = TEAMS[running.team].stone;
    const lift = s.sweep.active ? 0 : 16;
    const back = 14;
    drawBroom(ctx,
      running.x - Math.cos(ang) * back - Math.sin(ang) * (side + lift),
      running.y - Math.sin(ang) * back + Math.cos(ang) * (side + lift),
      ang, t / 55, color);
    drawBroom(ctx,
      running.x - Math.cos(ang) * back + Math.sin(ang) * (side + lift),
      running.y - Math.sin(ang) * back - Math.cos(ang) * (side + lift),
      ang, t / 55 + 2.4, color);
  }
  // Collision sparks.
  for (const spark of s.sparks) {
    ctx.globalAlpha = Math.max(0, spark.a);
    ctx.fillStyle = "#ffd94d";
    ctx.beginPath();
    ctx.arc(spark.x, spark.y, 4 + (1 - spark.a) * 14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Closest-stone marker while an end is live.
  if ((s.screen === "aim" || s.screen === "sliding") && s.stones.length) {
    const inPlay = s.stones.filter((st) => !st.out && distToTee(st) <= SHEET.rings[0] + SHEET.stoneR)
      .sort((a, b) => distToTee(a) - distToTee(b));
    if (inPlay.length) {
      const shot = inPlay[0];
      const label = `SHOT: ${TEAMS[shot.team].name}`;
      rr(ctx, shot.x - 62, shot.y - 52, 124, 24, 12);
      ctx.fillStyle = "rgba(255,255,255,0.94)";
      ctx.fill();
      ctx.strokeStyle = TEAMS[shot.team].stoneDark;
      ctx.lineWidth = 2;
      ctx.stroke();
      text(ctx, label, shot.x, shot.y - 40, 13.5,
        TEAMS[shot.team].stoneDark, "center", 900);
    }
  }
  drawPanel(ctx, s);
  drawMessage(ctx, s);
  if (s.screen === "sliding" || s.screen === "aiThink") drawBanner(ctx, s);
  drawOverlay(ctx, s);
}
