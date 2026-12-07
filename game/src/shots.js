// The screenshot scenes behind ?shot=start|play|survey|end. Each one plays the real rules
// forward from a fresh world, steered by an autopilot that flies to the nearest unsurveyed
// planet (or back to the station when fuel runs low) and holds the scanner in range, so the
// frame is what a real game looks like and the same seed always gives the same frame.
import { FIELD, FUEL, STEP, STATION } from './config.js';
import { EVENT_OVER, EVENT_WIN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 28;
const SURVEY_LIMIT_SECONDS = 120;
const END_LIMIT_SECONDS = 300;
/** Below this fuel the autopilot heads home to refuel instead of to the next planet. */
const REFUEL_AT = 45;

/**
 * Fly the ship like a careful pilot: pick a destination (the station when fuel is low, else
 * the nearest unsurveyed planet), aim for a speed that shrinks as the destination nears so
 * the ship brakes instead of overshooting, and thrust toward the gap between that speed and
 * the ship's real velocity. Returns { x, y, scan } for one world step.
 */
function autopilot(state) {
  const ship = state.ship;
  const needFuel = ship.fuel < REFUEL_AT;
  const nearStation = Math.hypot(ship.x - STATION.x, ship.y - STATION.y) < FUEL.refillRange - 10;
  let targetX = STATION.x;
  let targetY = STATION.y;
  let scan = false;
  if (!needFuel || nearStation) {
    const planet = state.planets.find((p) => !p.surveyed);
    if (planet) {
      targetX = planet.x;
      targetY = planet.y;
      const edge = Math.hypot(ship.x - planet.x, ship.y - planet.y) - planet.radius;
      if (edge < 58) scan = true;
    }
  }
  // Parked at the station with low tanks: sit still and let them fill.
  if (needFuel && nearStation && ship.fuel < FUEL.max - 2) return { x: 0, y: 0, scan: false };
  const dx = targetX - ship.x;
  const dy = targetY - ship.y;
  const distance = Math.hypot(dx, dy) || 1;
  const wantedSpeed = Math.min(420, distance * 1.4);
  let wantVx = (dx / distance) * wantedSpeed;
  let wantVy = (dy / distance) * wantedSpeed;
  // Steer clear of any rock close ahead: push the wanted velocity away from it, harder
  // the closer it is, so the ship skirts the rock instead of flying through it.
  for (const rock of state.asteroids) {
    const rx = ship.x - rock.x;
    const ry = ship.y - rock.y;
    const rockDistance = Math.hypot(rx, ry) || 1;
    if (rockDistance < 140) {
      const push = ((140 - rockDistance) / 140) * 420;
      wantVx += (rx / rockDistance) * push;
      wantVy += (ry / rockDistance) * push;
    }
  }
  const gapX = wantVx - ship.vx;
  const gapY = wantVy - ship.vy;
  const dead = 24;
  return {
    x: gapX > dead ? 1 : gapX < -dead ? -1 : 0,
    y: gapY > dead ? 1 : gapY < -dead ? -1 : 0,
    scan,
  };
}

/**
 * Set `world` to the named scene (start, play, survey or end; any other name is start) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'survey' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, { x: 0, y: 0, scan: false }, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'survey') {
    for (let index = 0; index < SURVEY_LIMIT_SECONDS / STEP; index += 1) {
      world.step(STEP, autopilot(world.state), false);
      const target = world.state.scanTarget;
      if (target !== null && target.scan >= 0.45) break;
      if (world.state.over) break;
    }
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.ore };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  for (let index = 0; index < limit / STEP; index += 1) {
    const events = world.step(STEP, autopilot(world.state), false);
    if (events & EVENT_WIN) break;
    if (events & EVENT_OVER) break;
  }
  return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.ore };
}
