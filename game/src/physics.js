// Flight model: throttle/pitch/bank discipline, stall and buffet, crosswind
// gusts, ground effect, fuel bingo with divert-or-push, per-part damage,
// gate threading, parachute drops, rival pace and graded landings.
import { damagePart } from "./state.js";

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function stallSpeedKt(flight) {
  const flapBonus = flight.flaps ? 7 : 0;
  return flight.airframe.stallKt + flight.mods.stall - flapBonus;
}

export function releasePayload(flight) {
  if (flight.payloadsLeft <= 0 || flight.mode !== "flying") return null;
  flight.payloadsLeft -= 1;
  const sack = { distM: flight.distM, lateral: flight.lateral, altM: flight.altM, fallMs: 0 };
  flight.falling.push(sack);
  return sack;
}

function scoreDropLanding(flight, sack, events) {
  const target = flight.course.drops.find((d) => !d.done);
  if (!target) { events.push({ type: "splash", text: "Sack down — no plot left" }); return; }
  const alongM = Math.abs(sack.distM - target.atM);
  const acrossM = Math.abs(sack.lateral - target.lat) * 260;
  const errorM = Math.hypot(alongM, acrossM);
  const bullseye = 90 * flight.mods.dropRadius;
  if (errorM < bullseye * 2.6) {
    target.done = true;
    const pts = Math.round((errorM < bullseye ? 150 : errorM < bullseye * 1.8 ? 100 : 60) * flight.mods.dropScore);
    target.score = pts;
    flight.score += pts;
    flight.objectivesDone += 1;
    events.push({ type: "dropHit", text: `Drop on the plot — +${pts} (${Math.round(errorM)} m off)` });
  } else {
    events.push({ type: "dropMiss", text: `Sack missed the plot by ${Math.round(errorM)} m` });
  }
}

function checkGateCrossing(flight, prevDistM, events) {
  for (const gate of flight.course.gates) {
    if (gate.done || prevDistM >= gate.atM || flight.distM < gate.atM) continue;
    gate.done = true;
    const latOff = Math.abs(flight.lateral - gate.lat);
    const altOff = Math.abs(flight.altM - gate.altM);
    const ring = flight.sortie.type === "night" && flight.mods.goggles ? 0.42 : 0.34;
    if (latOff < ring && altOff < 150) {
      gate.hit = true;
      const centred = latOff < 0.12 && altOff < 60;
      const pts = centred ? 150 : 100;
      flight.score += pts;
      flight.objectivesDone += 1;
      events.push({ type: "ring", text: centred ? `Dead-centre ring — +${pts}` : `Ring threaded — +${pts}` });
    } else {
      events.push({ type: "ringMiss", text: "Ring missed — line up earlier" });
      if (latOff < ring + 0.1) damagePart(flight, flight.lateral < gate.lat ? 1 : 2, 6);
    }
  }
}

export function gradeLanding(flight) {
  const sink = Math.abs(flight.vspeedMs);
  const centre = Math.abs(flight.lateral);
  const speed = flight.speedKt;
  if (sink < 1.6 && centre < 0.16 && speed < 78) return { grade: "A", note: "Feather touchdown on the centreline" };
  if (sink < 2.8 && centre < 0.3 && speed < 92) return { grade: "B", note: "Firm but tidy arrival" };
  if (sink < 4.2 && centre < 0.5) return { grade: "C", note: "Heavy arrival — floats complained" };
  return { grade: "D", note: "Hard arrival — the hangar crew winced" };
}

function touchDown(flight, events) {
  flight.altM = 0;
  const sink = Math.abs(flight.vspeedMs);
  const onStrip = flight.distM > flight.course.stripAtM - 700 && Math.abs(flight.lateral) < 0.55;
  if (sink > 6.5 || flight.speedKt > 125) {
    if (flight.mods.chute > 0 && !flight.chuteUsed) {
      flight.chuteUsed = true;
      flight.vspeedMs = -1.2;
      flight.altM = 24;
      events.push({ type: "chute", text: "Ballistic chute fired — saved!" });
      return;
    }
    flight.crashed = true;
    flight.finished = true;
    damagePart(flight, 4, 55); damagePart(flight, 3, 35); damagePart(flight, 0, 30);
    events.push({ type: "crash", text: "Hard crash on the slope" });
    return;
  }
  flight.landed = true;
  flight.finished = true;
  const graded = gradeLanding(flight);
  flight.grade = graded.grade;
  flight.gradeNote = graded.note + (onStrip ? " on the terrace strip." : " off-strip in the plots.");
  if (sink > 3) { damagePart(flight, 4, sink * 5); damagePart(flight, 5, sink * 3); }
  const gradePts = { A: 400, B: 280, C: 160, D: 70 }[graded.grade];
  flight.score += gradePts + (onStrip ? 120 : 0);
  if (flight.sortie.type === "landing") flight.objectivesDone = 1;
  events.push({ type: "landed", text: `Touchdown — grade ${graded.grade}` });
}

// One physics step. input: {throttleDelta, pitchInput, bankInput} each -1..1.
export function stepFlight(flight, input, dt) {
  const events = [];
  if (flight.mode !== "flying" || flight.finished) return events;
  flight.time += dt;
  const mods = flight.mods;

  flight.throttle = clamp(flight.throttle + input.throttleDelta * dt * 0.55, 0, 1);
  const agility = 0.55 + flight.airframe.agility * 0.75;
  flight.pitch = clamp(flight.pitch + input.pitchInput * dt * 0.85 * agility, -0.62, 0.62);
  if (mods.trim && Math.abs(input.pitchInput) < 0.05) flight.pitch *= 1 - dt * 0.7;
  flight.bank = clamp(flight.bank + input.bankInput * dt * 1.5 * agility, -0.85, 0.85);
  if (Math.abs(input.bankInput) < 0.05) flight.bank *= 1 - dt * 1.6;

  // Gusts: deterministic swell, stronger in storm and ash sorties.
  const gustAmp = flight.sortie.weather === "storm" ? 9 : flight.sortie.weather === "ash" ? 7 : flight.sortie.weather === "gust" ? 6 : 2.5;
  flight.gustKt = Math.sin(flight.time * 0.9) * gustAmp + Math.sin(flight.time * 2.7) * gustAmp * 0.4;

  const cruise = flight.airframe.cruiseKt + mods.cruise;
  const enginePower = flight.engineOut ? 0 : flight.throttle * mods.power;
  const targetSpeed = 34 + enginePower * (cruise - 20) - flight.pitch * 38 - (flight.flaps ? 9 : 0) - (flight.gearDown ? 4 : 0) - (flight.brake ? 16 : 0);
  flight.speedKt += (targetSpeed - flight.speedKt) * dt * 0.55;

  const stallKt = stallSpeedKt(flight);
  flight.stall = flight.speedKt < stallKt;
  flight.buffet = flight.stall ? 1 : flight.speedKt < stallKt + (mods.buffet ? 14 : 8) ? 0.45 : 0;
  if (flight.stall) flight.pitch = Math.max(-0.4, flight.pitch - dt * 0.8);

  // Crater thermal: free lift in the column over the cone (sortie 4 and 11).
  let thermalLift = 0;
  if (flight.sortie.weather === "thermal" || flight.sortie.n === 11) {
    const inColumn = Math.abs(flight.lateral + 0.35) < 0.3 && flight.altM > 180 && flight.altM < 980;
    if (inColumn) { thermalLift = 5.2; flight.thermalGain += thermalLift * dt; }
  }

  flight.groundEffect = flight.altM < 16 && flight.altM > 0;
  const lift = flight.pitch * (flight.speedKt / 9) - (flight.stall ? 7.5 : 0.9) + thermalLift + (flight.groundEffect ? 1.5 : 0);
  flight.vspeedMs += (lift - flight.vspeedMs) * dt * 1.4;

  const prevDistM = flight.distM;
  flight.distM += flight.speedKt * 0.514 * dt * 3.2; // course metres, compressed for game pace
  flight.altM += flight.vspeedMs * dt;
  flight.headingDeg = (flight.headingDeg + flight.bank * dt * 26 + 360) % 360;
  const windDrift = (flight.windKt + flight.gustKt) * 0.0016 * dt;
  flight.lateral = clamp(flight.lateral + flight.bank * dt * 0.34 + windDrift, -1.25, 1.25);
  flight.slip = clamp(flight.bank * 0.7 + windDrift * 40, -1, 1);

  // Fuel burn and the bingo decision.
  if (!flight.engineOut) {
    flight.fuelPct = Math.max(0, flight.fuelPct - dt * (0.32 + flight.throttle * 0.85));
    if (flight.fuelPct <= 0) { flight.engineOut = true; events.push({ type: "engineOut", text: "Tanks dry — glide for the strip!" }); }
    else if (flight.fuelPct < 25 && !flight.bingoPrompted) {
      flight.bingoPrompted = true;
      flight.mode = "divert";
      events.push({ type: "bingo", text: "Bingo fuel — divert or push?" });
    }
  }

  // Ash eats the engine and hopper unless filtered.
  if (flight.sortie.weather === "ash") {
    damagePart(flight, 0, dt * 0.55 * mods.ashGuard);
    if (flight.parts[0] < 45 && flight.throttle > 0.85) flight.throttle = 0.85;
  }
  if (flight.sortie.weather === "storm" && Math.abs(flight.gustKt) > 11) damagePart(flight, 3, dt * 0.8);

  checkGateCrossing(flight, prevDistM, events);

  for (const sack of flight.falling) {
    sack.fallMs += dt * 1000;
    sack.altM -= dt * 52;
    sack.distM += flight.speedKt * 0.514 * dt * 0.55;
    sack.lateral += windDrift * 0.6;
    if (sack.altM <= 0 && !sack.landed) { sack.landed = true; scoreDropLanding(flight, sack, events); }
  }
  flight.falling = flight.falling.filter((s) => !s.landed || s.fallMs < 2600);

  // Rival courier Bima flies his own pace on race sorties, loiters otherwise.
  if (flight.sortie.type === "race") {
    flight.rivalSpeed = 118 + Math.sin(flight.time * 0.35) * 9;
    flight.rivalDistM += flight.rivalSpeed * 0.514 * dt * 3.2;
  } else {
    flight.rivalDistM = flight.distM - 620 + Math.sin(flight.time * 0.4) * 90;
  }

  if (flight.time - flight.lastTraceAt > 1.2) {
    flight.lastTraceAt = flight.time;
    flight.altTrace.push(Math.round(flight.altM));
    if (flight.altTrace.length > 90) flight.altTrace.shift();
  }

  if (flight.altM <= 0 && flight.vspeedMs < 0) touchDown(flight, events);
  else if (flight.distM >= flight.course.courseM + 500 && !flight.finished) {
    flight.finished = true;
    flight.grade = flight.objectivesDone >= flight.sortie.goal ? "B" : "C";
    flight.gradeNote = "Flew the course out past the strip.";
    events.push({ type: "courseEnd", text: "Course complete" });
  }
  return events;
}

// The divert-or-push choice: Y lands at the alternate hamlet strip for
// partial credit; N pushes on with the bingo tanks.
export function chooseDivert(flight, divert) {
  flight.mode = "flying";
  if (divert) {
    flight.diverted = true;
    flight.finished = true;
    flight.landed = true;
    flight.grade = "C";
    flight.gradeNote = "Diverted to the hamlet strip — safe, partial credit.";
    flight.score += 90;
    return "Diverted — safe on the hamlet strip";
  }
  flight.pushedOn = true;
  return "Pushing on — bingo fuel, no margin";
}

export function nextObjective(flight) {
  const gate = flight.course.gates.find((g) => !g.done);
  const drop = flight.course.drops.find((d) => !d.done);
  const candidates = [];
  if (gate) candidates.push({ kind: "gate", atM: gate.atM, lat: gate.lat, altM: gate.altM });
  if (drop) candidates.push({ kind: "drop", atM: drop.atM, lat: drop.lat, altM: 0 });
  candidates.sort((a, b) => a.atM - b.atM);
  if (candidates.length) return candidates[0];
  return { kind: "strip", atM: flight.course.stripAtM, lat: 0, altM: 0 };
}
