// Starlight Expedition — tuning constants. All original work by the author.
export const CONFIG = {
  viewW: 1280,
  viewH: 720,
  worldRadius: 3400,
  starRadius: 150,
  thrustAccel: 170,
  turnRate: 3.4,
  drag: 0.10,
  maxSpeed: 460,
  fuelMax: 100,
  fuelBurnThrust: 5.5,   // per second of thrust
  fuelBurnBrake: 4.0,
  scanCost: 3,
  scanRange: 320,        // distance from planet centre at which scanning works
  scanTime: 1.4,         // seconds to complete a scan
  landRange: 46,         // extra distance beyond planet radius for landing
  landMaxSpeed: 70,
  landTime: 1.6,
  hullMax: 100,
  asteroidDamage: 14,
  sunHeatRadius: 420,    // closer than this to the star, hull burns
  sunHeatDps: 9,
  relicsToWin: 3,
  oreValue: 12,
  iceValue: 8,
  crystalValue: 30,
  relicValue: 250,
  depotRefuelRate: 45,   // fuel per second while docked at a depot
  autopilotTurn: 2.6,
  autopilotThrust: 0.85,
};
