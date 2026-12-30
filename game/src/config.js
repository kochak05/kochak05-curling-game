// Curling Warung Es — sheet geometry, teams and match shape.
// The sheet runs left to right: hack on the left, the house on the right,
// seen from directly above so every ring and stone reads at a glance.

export const VIEW = { w: 1280, h: 800 };

export const SHEET = {
  left: 56,          // ice starts here
  right: 952,        // ice ends here (the right panel is the scoreboard)
  top: 104,
  bottom: 700,
  hackX: 128,        // where every stone is delivered from
  hogX: 392,         // a stone must cross this line to stay in play
  houseX: 772,       // centre of the house (the tee)
  houseY: 402,
  backX: 940,        // past this line a stone is out
  stoneR: 19,
  rings: [152, 114, 76, 38], // 12ft, 8ft, 4ft, button — outer to inner
};

export const MATCH = {
  ends: 4,           // four ends, then an extra end if the score is tied
  stonesPerEnd: 4,   // four stones each per end: short ends, real plans
};

export const TEAMS = {
  red: {
    id: "red",
    name: "MERAH",
    who: "Kamu · Warung Es",
    stone: "#d92b2b",
    stoneDark: "#8f1414",
    handle: "#ffd9d9",
    ink: "#ffffff",
  },
  gold: {
    id: "gold",
    name: "KUNING",
    who: "Bang Es · AI",
    stone: "#f2b705",
    stoneDark: "#9c7400",
    handle: "#fff3cf",
    ink: "#3a2a00",
  },
};

// Weight bands on the power meter, named the way a skip calls the shot.
// Power is 0..100; the physics turns it into a release speed.
export const WEIGHTS = [
  { upTo: 34, label: "GUARD", hint: "di depan house" },
  { upTo: 58, label: "DRAW", hint: "ke button" },
  { upTo: 78, label: "HIT", hint: "tabrak keluar" },
  { upTo: 100, label: "PEEL", hint: "sangat keras" },
];

export function weightFor(power) {
  return WEIGHTS.find((w) => power <= w.upTo) || WEIGHTS[WEIGHTS.length - 1];
}

export function otherTeam(id) {
  return id === "red" ? "gold" : "red";
}

// Distance from a stone's centre to the tee.
export function distToTee(stone) {
  return Math.hypot(stone.x - SHEET.houseX, stone.y - SHEET.houseY);
}

// A stone counts when any part of it touches the outer ring.
export function inHouse(stone) {
  return distToTee(stone) <= SHEET.rings[0] + SHEET.stoneR;
}
