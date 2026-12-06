// Astral Drift — tuning constants. All distances in world units, all times in seconds.
export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 2600, height: 1800 };
export const STEP = 1 / 60;

export const SHIP = {
  radius: 14,
  turnRate: 3.4, // radians per second
  thrust: 260, // acceleration
  brake: 200,
  maxSpeed: 320,
  drag: 0.35, // per second, exponential
  hull: 100,
  fuel: 100,
  fuelDrain: 2.2, // per second while thrusting
};

// Survey sites: name, position, colour, radius, resource, credits, blurb.
export const SITES = [
  { id: 'vireo', name: 'Vireo Prime', x: 420, y: 380, radius: 58, color: '#5ecf7a', ring: false, resource: 'Biomass', credits: 120, blurb: 'Verdant world, thick with spore forests.' },
  { id: 'kestrel', name: 'Kestrel-9', x: 2150, y: 420, radius: 52, color: '#e0a458', ring: false, resource: 'Titanium', credits: 150, blurb: 'Desert world, dunes of raw ore.' },
  { id: 'marrow', name: 'Marrow Deep', x: 2280, y: 1420, radius: 60, color: '#8fd3e8', ring: false, resource: 'Helium-3', credits: 200, blurb: 'Ice world, frozen gas beneath the crust.' },
  { id: 'iona', name: 'Iona', x: 480, y: 1450, radius: 46, color: '#e86a4a', ring: false, resource: 'Obsidian Glass', credits: 180, blurb: 'Volcanic moon, rivers of cooling glass.' },
  { id: 'tessellate', name: 'Tessellate', x: 1300, y: 240, radius: 74, color: '#c9a7e8', ring: true, resource: 'Xenon Gas', credits: 160, blurb: 'Ringed gas giant, rich upper clouds.' },
  { id: 'halcyon', name: 'Halcyon Gate', x: 1300, y: 1560, radius: 54, color: '#f2d06b', ring: false, resource: 'Salvage', credits: 100, blurb: 'Derelict station. Dock here to refuel.', station: true },
];

export const ASTEROIDS = { count: 26, minRadius: 12, maxRadius: 30, maxSpeed: 26, hitDamage: 8, invulnSeconds: 1.0 };

export const SURVEY = { range: 46, maxSpeed: 70, seconds: 1.2 };
export const SCORE = { hullBonus: 2, timeBonusPerSecond: 1, timeBonusCap: 600 };
