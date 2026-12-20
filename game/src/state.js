// Session state: career progress, one sortie in flight, seeded randomness.
import { AIRFRAMES, SORTIES, REFITS, ACHIEVEMENTS, RANKS, PARTS } from "./data.js";

// Deterministic RNG so screenshots and world scatter never flicker between runs.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createCareer() {
  return {
    credits: 350,
    totalScore: 0,
    airframeIndex: 0,
    selectedSortie: 0,
    doneSorties: {},        // sortie n -> best grade letter
    ownedRefits: {},        // refit id -> true
    achievements: {},       // achievement id -> true
    ringsTotal: 0,
    dropsTotal: 0,
    thermalClimb: 0,
    pushedBingo: false,
    beatRival: false,
    gradeA: false,
  };
}

export function careerRank(career) {
  let rank = RANKS[0];
  for (const r of RANKS) if (career.totalScore >= r.score) rank = r;
  return rank;
}

export function refitMods(career) {
  const mods = { power: 1, tank: 1, stall: 0, tough: 1, ashGuard: 1, lead: 0, dropRadius: 1, payload: 0, cruise: 0, dropScore: 1, chute: 0, radar: 0, trim: 0, goggles: 0, lights: 0, cooler: 0, buffet: 0, pitot: 0 };
  for (const refit of REFITS) {
    if (!career.ownedRefits[refit.id]) continue;
    for (const [key, value] of Object.entries(refit.mod)) {
      if (key === "power" || key === "tank" || key === "tough" || key === "dropRadius" || key === "dropScore" || key === "ashGuard") mods[key] *= value;
      else mods[key] += value;
    }
  }
  return mods;
}

// Build the gates / drop targets for one sortie from a fixed seed.
export function buildCourse(sortie) {
  const rng = makeRng(1200 + sortie.n * 77);
  const gates = [];
  const drops = [];
  const legM = 900;
  const isDrop = sortie.type === "drops" || sortie.type === "mixed";
  for (let i = 0; i < sortie.goal; i++) {
    const atM = legM * (i + 1);
    const lat = (rng() * 2 - 1) * 0.55;
    if (isDrop && (sortie.type === "drops" || i % 2 === 1)) {
      drops.push({ atM, lat, done: false, score: 0 });
    } else {
      gates.push({ atM, lat, altM: 260 + rng() * 320, done: false, hit: false });
    }
  }
  const courseM = legM * (sortie.goal + 1.6);
  return { gates, drops, courseM, stripAtM: courseM };
}

export function createFlight(career, sortieIndex) {
  const sortie = SORTIES[sortieIndex];
  const airframe = AIRFRAMES[career.airframeIndex];
  const mods = refitMods(career);
  const course = buildCourse(sortie);
  const payloads = (sortie.type === "drops" || sortie.type === "mixed" ? sortie.goal + 2 : 2) + mods.payload;
  return {
    sortie, airframe, mods, course,
    mode: "flying",           // flying | divert | paused | help | debrief
    camera: "cockpit",        // cockpit | chase
    time: 0,
    distM: 0, lateral: 0, altM: 420, speedKt: airframe.cruiseKt - 6,
    headingDeg: 4, vspeedMs: 0, throttle: 0.72, pitch: 0.02, bank: 0,
    fuelPct: Math.min(100, sortie.fuel * mods.tank),
    flaps: false, gearDown: true, brake: false,
    parts: PARTS.map(() => 100),
    score: 0, objectivesDone: 0,
    payloadsLeft: payloads, falling: [],
    rivalDistM: -240, rivalSpeed: 0,
    windKt: sortie.windKt, gustKt: 0, slip: 0,
    stall: false, buffet: 0, groundEffect: false, engineOut: false,
    bingoPrompted: false, diverted: false, pushedOn: false,
    banner: "", bannerUntil: 0, toast: "", toastUntil: 0,
    altTrace: [], lastTraceAt: 0,
    landed: false, crashed: false, grade: "", gradeNote: "",
    thermalGain: 0, chuteUsed: false,
    finished: false, creditsEarned: 0, newAchievements: [],
  };
}

export function damagePart(flight, partIndex, amount) {
  const scaled = amount / flight.mods.tough;
  flight.parts[partIndex] = Math.max(0, flight.parts[partIndex] - scaled);
}

export function totalDamage(flight) {
  const avg = flight.parts.reduce((a, b) => a + b, 0) / flight.parts.length;
  return Math.round(100 - avg);
}

// Check every achievement condition; returns ids newly unlocked.
export function checkAchievements(career) {
  const done = (n) => Boolean(career.doneSorties[n]);
  const conditions = {
    furrow: done(1), rings: career.ringsTotal >= 25, sower: career.dropsTotal >= 15,
    clinic: done(3), thermal: career.thermalClimb >= 300, ash: done(5),
    night: done(6), rival: career.beatRival, bingo: career.pushedBingo,
    storm: done(9), feather: career.gradeA,
    legend: SORTIES.every((s) => done(s.n)),
  };
  const fresh = [];
  for (const ach of ACHIEVEMENTS) {
    if (conditions[ach.id] && !career.achievements[ach.id]) {
      career.achievements[ach.id] = true;
      fresh.push(ach.id);
    }
  }
  return fresh;
}
