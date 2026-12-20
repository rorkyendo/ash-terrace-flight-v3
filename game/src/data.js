// Ash Terrace data: 12 sorties, 2 airframes, 18 refits, 12 achievements, 6 career ranks.
// Every number the title claims lives here as real, playable content.

export const AIRFRAMES = [
  {
    id: "tm2", name: "TM-2 Terrace Mule", role: "Floatplane seed hauler",
    speed: 0.62, payload: 0.9, agility: 0.55, toughness: 0.85,
    cruiseKt: 96, stallKt: 48, tank: 100, paint: "#f3e3c2", accent: "#c8432b", mark: "AT-3",
  },
  {
    id: "kr1", name: "KR-1 Kite Runner", role: "Fast slope courier",
    speed: 0.92, payload: 0.5, agility: 0.9, toughness: 0.5,
    cruiseKt: 128, stallKt: 56, tank: 78, paint: "#f7c948", accent: "#14532d", mark: "KR-1",
  },
];

// type: gates | drops | thermal | divert | night | race | bingo | storm | landing | mixed
export const SORTIES = [
  { n: 1, name: "First Furrow", type: "gates", goal: 5, tod: "dawn", weather: "clear", windKt: 4, fuel: 82, reward: 120, brief: "Thread 5 gold rings over the terraces" },
  { n: 2, name: "Seed the Dry Plots", type: "drops", goal: 4, tod: "morning", weather: "clear", windKt: 6, fuel: 78, reward: 160, brief: "Drop seed sacks on 4 dry plots" },
  { n: 3, name: "Clinic Pod Run", type: "drops", goal: 3, tod: "dawn", weather: "mist", windKt: 5, fuel: 74, reward: 200, brief: "Parachute clinic pods to the village" },
  { n: 4, name: "Crater Thermal", type: "thermal", goal: 3, tod: "morning", weather: "thermal", windKt: 7, fuel: 70, reward: 240, brief: "Ride the crater thermal, thread 3 rings" },
  { n: 5, name: "Ashfall Divert", type: "divert", goal: 3, tod: "dusk", weather: "ash", windKt: 11, fuel: 46, reward: 300, brief: "Ash squall: divert or push on bingo fuel" },
  { n: 6, name: "Night Lanterns", type: "night", goal: 6, tod: "night", weather: "clear", windKt: 3, fuel: 80, reward: 320, brief: "Thread 6 lantern gates over the village" },
  { n: 7, name: "Rival Race", type: "race", goal: 5, tod: "morning", weather: "clear", windKt: 8, fuel: 76, reward: 360, brief: "Beat Bima the rival courier to the strip" },
  { n: 8, name: "Bingo Fuel", type: "bingo", goal: 4, tod: "dusk", weather: "gust", windKt: 10, fuel: 52, reward: 400, brief: "Long haul home on bingo fuel" },
  { n: 9, name: "Storm Wall", type: "storm", goal: 4, tod: "dusk", weather: "storm", windKt: 18, fuel: 84, reward: 460, brief: "Crosswind wall: 4 rings in the gusts" },
  { n: 10, name: "Flood Relief", type: "drops", goal: 5, tod: "morning", weather: "gust", windKt: 12, fuel: 72, reward: 520, brief: "5 relief drops to flooded hamlets" },
  { n: 11, name: "Volcano Dawn Patrol", type: "mixed", goal: 6, tod: "dawn", weather: "mist", windKt: 9, fuel: 68, reward: 600, brief: "Rings and drops around the smoking cone" },
  { n: 12, name: "Graded Landing Final", type: "landing", goal: 1, tod: "dawn", weather: "gust", windKt: 13, fuel: 60, reward: 800, brief: "One precision landing, graded A to D" },
];

export const REFITS = [
  { id: "turbo", name: "Turbocharger", effect: "+12% climb power", cost: 220, mod: { power: 1.12 } },
  { id: "tank", name: "Long-Range Tank", effect: "+30% fuel", cost: 260, mod: { tank: 1.3 } },
  { id: "stol", name: "STOL Flaps", effect: "Stall speed -8 kt", cost: 240, mod: { stall: -8 } },
  { id: "floats", name: "Reinforced Floats", effect: "Gear damage halved", cost: 200, mod: { tough: 1.4 } },
  { id: "ashfilter", name: "Ash Filter", effect: "Ash hurts engine less", cost: 210, mod: { ashGuard: 0.4 } },
  { id: "gps", name: "GPS Plotter", effect: "Drop lead marker shown", cost: 180, mod: { lead: 1 } },
  { id: "spreader", name: "Seed Spreader", effect: "Drop scoring radius +40%", cost: 230, mod: { dropRadius: 1.4 } },
  { id: "net", name: "Cargo Net", effect: "+2 payloads per sortie", cost: 190, mod: { payload: 2 } },
  { id: "pitot", name: "Heated Pitot", effect: "No icing speed errors", cost: 150, mod: { pitot: 1 } },
  { id: "led", name: "LED Landing Lights", effect: "Night strip brighter", cost: 160, mod: { lights: 1 } },
  { id: "prop", name: "Carbon Prop", effect: "+8 kt cruise", cost: 280, mod: { cruise: 8 } },
  { id: "vortex", name: "Vortex Generators", effect: "Buffet warning earlier", cost: 170, mod: { buffet: 1 } },
  { id: "cooler", name: "Oil Cooler", effect: "Engine temp stays green", cost: 155, mod: { cooler: 1 } },
  { id: "chute", name: "Ballistic Chute", effect: "One crash becomes a landing", cost: 420, mod: { chute: 1 } },
  { id: "radar", name: "Weather Radar", effect: "Gusts forecast on HUD", cost: 300, mod: { radar: 1 } },
  { id: "trim", name: "Autopilot Trim", effect: "Holds pitch hands-off", cost: 260, mod: { trim: 1 } },
  { id: "hopper", name: "Extra Hopper", effect: "+25% drop score", cost: 240, mod: { dropScore: 1.25 } },
  { id: "goggles", name: "Night Goggles", effect: "Lantern gates glow bigger", cost: 200, mod: { goggles: 1 } },
];

export const ACHIEVEMENTS = [
  { id: "furrow", name: "First Furrow", hint: "Finish sortie 1", icon: "◎" },
  { id: "rings", name: "Ring Master", hint: "Thread 25 rings total", icon: "◉" },
  { id: "sower", name: "Seed Sower", hint: "Land 15 drops total", icon: "✿" },
  { id: "clinic", name: "Clinic Angel", hint: "Finish the clinic run", icon: "✚" },
  { id: "thermal", name: "Thermal Rider", hint: "Climb 300 m in a thermal", icon: "♨" },
  { id: "ash", name: "Ash Dodger", hint: "Finish Ashfall Divert", icon: "☁" },
  { id: "night", name: "Night Owl", hint: "Finish Night Lanterns", icon: "☾" },
  { id: "rival", name: "Rival Beaten", hint: "Beat Bima in the race", icon: "⚑" },
  { id: "bingo", name: "Bingo Nerves", hint: "Push on and still land", icon: "⛽" },
  { id: "storm", name: "Storm Crosser", hint: "Finish Storm Wall", icon: "ϟ" },
  { id: "feather", name: "Feather Landing", hint: "Grade A landing", icon: "🪶" },
  { id: "legend", name: "Terrace Legend", hint: "Finish all 12 sorties", icon: "★" },
];

export const RANKS = [
  { name: "Seed Runner", score: 0 },
  { name: "Terrace Pilot", score: 900 },
  { name: "Slope Courier", score: 2200 },
  { name: "Ash Captain", score: 4000 },
  { name: "Volcano Ace", score: 6500 },
  { name: "Legend of the Terrace", score: 10000 },
];

export const PARTS = ["ENGINE", "WING L", "WING R", "TAIL", "GEAR", "HOPPER"];
export const RIVAL_NAME = "Bima";
