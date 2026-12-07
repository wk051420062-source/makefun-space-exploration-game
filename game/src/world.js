// The game's rules and state, with no drawing and no browser in it: the survey ship, the five
// planets, the drifting asteroids and the home station. step() advances one fixed step and
// returns what happened as bit flags, so the caller can react (sounds, announcements) without
// the world knowing about screens or sound. Nothing here allocates after createWorld returns,
// except log lines, which are capped.
import { ASTEROIDS, FIELD, FUEL, HULL, LOG_LINES, PLANETS, SCAN, SHIP, STATION } from './config.js';

export const EVENT_SURVEY = 1;
export const EVENT_HIT = 2;
export const EVENT_FUEL_LOW = 4;
export const EVENT_WIN = 8;
export const EVENT_OVER = 16;

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function createWorld(random) {
  const ship = { x: STATION.x, y: STATION.y - 70, vx: 0, vy: 0, angle: -Math.PI / 2, hull: HULL.max, fuel: FUEL.max, invulnerable: 0, thrusting: false };
  const planets = PLANETS.map((p) => ({ ...p, surveyed: false, scan: 0 }));
  const asteroids = [];
  for (let index = 0; index < ASTEROIDS.count; index += 1) {
    asteroids.push({ x: 0, y: 0, vx: 0, vy: 0, radius: 0, spin: 0, angle: 0 });
  }
  const log = [];
  const state = {
    ship, planets, asteroids, log,
    ore: 0, surveyed: 0, elapsed: 0, won: false, over: false, overReason: '',
    scanTarget: null, fuelLowWarned: false, thrustX: 0, thrustY: 0,
  };

  function addLog(line) {
    // Never stack the same line twice in a row (a warning that fires every time the ship
    // dips in and out of the station's range reads as a stuck record).
    if (log.length > 0 && log[log.length - 1] === line) return;
    log.push(line);
    if (log.length > LOG_LINES) log.shift();
  }

  function placeAsteroids() {
    for (const rock of asteroids) {
      // Keep the launch lane near the station and the planets' scan rings clear at boot.
      let x = 0;
      let y = 0;
      let clear = false;
      let tries = 0;
      while (!clear && tries < 40) {
        tries += 1;
        x = 60 + random() * (FIELD.width - 120);
        y = 60 + random() * (FIELD.height - 120);
        clear = distance(x, y, STATION.x, STATION.y) > 130;
        for (const planet of planets) {
          if (distance(x, y, planet.x, planet.y) < planet.radius + SCAN.range + 50) clear = false;
        }
      }
      rock.x = x;
      rock.y = y;
      const speed = ASTEROIDS.minSpeed + random() * (ASTEROIDS.maxSpeed - ASTEROIDS.minSpeed);
      const heading = random() * Math.PI * 2;
      rock.vx = Math.cos(heading) * speed;
      rock.vy = Math.sin(heading) * speed;
      rock.radius = ASTEROIDS.minRadius + random() * (ASTEROIDS.maxRadius - ASTEROIDS.minRadius);
      rock.angle = random() * Math.PI * 2;
      rock.spin = (random() - 0.5) * 1.2;
    }
  }

  function reset() {
    ship.x = STATION.x;
    ship.y = STATION.y - 70;
    ship.vx = 0;
    ship.vy = 0;
    ship.angle = -Math.PI / 2;
    ship.hull = HULL.max;
    ship.fuel = FUEL.max;
    ship.invulnerable = 0;
    ship.thrusting = false;
    for (const planet of planets) {
      planet.surveyed = false;
      planet.scan = 0;
    }
    placeAsteroids();
    log.length = 0;
    addLog('Survey ship Wayfinder launched.');
    addLog('Survey all 5 planets. Hold SPACE near one to scan.');
    state.ore = 0;
    state.surveyed = 0;
    state.elapsed = 0;
    state.won = false;
    state.over = false;
    state.overReason = '';
    state.scanTarget = null;
    state.fuelLowWarned = false;
    state.thrustX = 0;
    state.thrustY = 0;
  }

  function nearestUnsurveyed() {
    let best = null;
    let bestDistance = Infinity;
    for (const planet of planets) {
      if (planet.surveyed) continue;
      const d = distance(ship.x, ship.y, planet.x, planet.y) - planet.radius;
      if (d < bestDistance) {
        bestDistance = d;
        best = planet;
      }
    }
    return best;
  }

  /**
   * One fixed step. `input` is { x, y, scan }: a thrust direction (each -1, 0 or 1) and whether
   * the scanner is held. With `harmless` set (the title screen's backdrop) the ship drifts and
   * the rocks tumble, but nothing is damaged, nothing scores and nothing ends.
   */
  function step(dt, input, harmless) {
    let events = 0;
    if (state.over) return events;
    state.elapsed += dt;

    const thrusting = (input.x !== 0 || input.y !== 0) && ship.fuel > 0;
    ship.thrusting = thrusting;
    if (thrusting) {
      const len = Math.hypot(input.x, input.y) || 1;
      ship.vx += (input.x / len) * SHIP.thrust * dt;
      ship.vy += (input.y / len) * SHIP.thrust * dt;
      ship.angle = Math.atan2(input.y, input.x);
      ship.fuel = Math.max(0, ship.fuel - FUEL.thrustDrain * dt);
    } else {
      ship.fuel = Math.max(0, ship.fuel - FUEL.idleDrain * dt);
    }
    const drag = Math.exp(-SHIP.drag * dt);
    ship.vx *= drag;
    ship.vy *= drag;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    // The sector's edge is a soft wall: the ship slides along it instead of leaving the map.
    if (ship.x < SHIP.radius) { ship.x = SHIP.radius; ship.vx = Math.abs(ship.vx) * 0.4; }
    if (ship.x > FIELD.width - SHIP.radius) { ship.x = FIELD.width - SHIP.radius; ship.vx = -Math.abs(ship.vx) * 0.4; }
    if (ship.y < SHIP.radius) { ship.y = SHIP.radius; ship.vy = Math.abs(ship.vy) * 0.4; }
    if (ship.y > FIELD.height - SHIP.radius) { ship.y = FIELD.height - SHIP.radius; ship.vy = -Math.abs(ship.vy) * 0.4; }
    if (ship.invulnerable > 0) ship.invulnerable = Math.max(0, ship.invulnerable - dt);

    // Refuel at the station. The low-fuel warning latches until the tanks are well filled
    // again, so it fires once per low stretch instead of once per dip in and out of range.
    const nearStation = distance(ship.x, ship.y, STATION.x, STATION.y) < FUEL.refillRange;
    if (nearStation && ship.fuel < FUEL.max) ship.fuel = Math.min(FUEL.max, ship.fuel + FUEL.refillRate * dt);
    if (ship.fuel >= 60) state.fuelLowWarned = false;
    if (!harmless && !state.fuelLowWarned && ship.fuel <= FUEL.lowAt && ship.fuel > 0) {
      state.fuelLowWarned = true;
      addLog('Fuel low — return to Wayfinder Station to refuel.');
      events |= EVENT_FUEL_LOW;
    }

    // Asteroids drift, wrap at the edges, and hurt on contact.
    for (const rock of asteroids) {
      rock.x += rock.vx * dt;
      rock.y += rock.vy * dt;
      rock.angle += rock.spin * dt;
      if (rock.x < -rock.radius) rock.x = FIELD.width + rock.radius;
      if (rock.x > FIELD.width + rock.radius) rock.x = -rock.radius;
      if (rock.y < -rock.radius) rock.y = FIELD.height + rock.radius;
      if (rock.y > FIELD.height + rock.radius) rock.y = -rock.radius;
      if (harmless || ship.invulnerable > 0) continue;
      if (distance(ship.x, ship.y, rock.x, rock.y) < SHIP.radius + rock.radius * 0.8) {
        ship.hull = Math.max(0, ship.hull - HULL.hitDamage);
        ship.invulnerable = SHIP.invulnerable;
        // A glancing knock: shove the ship away from the rock.
        const d = distance(ship.x, ship.y, rock.x, rock.y) || 1;
        ship.vx += ((ship.x - rock.x) / d) * 160;
        ship.vy += ((ship.y - rock.y) / d) * 160;
        addLog(`Asteroid strike! Hull ${Math.round(ship.hull)}%.`);
        events |= EVENT_HIT;
        if (ship.hull <= 0) {
          state.over = true;
          state.overReason = 'hull';
          state.scanTarget = null;
          events |= EVENT_OVER;
          return events;
        }
      }
    }

    // Scanning: hold the scanner inside a planet's ring and the survey completes.
    const target = nearestUnsurveyed();
    state.scanTarget = null;
    if (target !== null) {
      const edge = distance(ship.x, ship.y, target.x, target.y) - target.radius;
      if (edge < SCAN.range) {
        state.scanTarget = target;
        if (input.scan && !harmless) {
          target.scan += dt / SCAN.seconds;
          if (target.scan >= 1) {
            target.scan = 1;
            target.surveyed = true;
            state.surveyed += 1;
            state.ore += target.ore;
            addLog(`Surveyed ${target.name} — ${target.resource} +${target.ore} ore.`);
            events |= EVENT_SURVEY;
            if (state.surveyed >= planets.length) {
              state.won = true;
              state.over = true;
              state.overReason = 'win';
              state.scanTarget = null;
              addLog('Sector survey complete. All 5 planets charted.');
              events |= EVENT_WIN | EVENT_OVER;
              return events;
            }
          }
        }
      }
    }

    // Out of fuel, away from the station, with no way to move: stranded.
    if (!harmless && ship.fuel <= 0 && !nearStation) {
      state.over = true;
      state.overReason = 'fuel';
      state.scanTarget = null;
      addLog('Out of fuel — the Wayfinder drifts dark.');
      events |= EVENT_OVER;
    }
    return events;
  }

  reset();
  return { state, reset, step, nearestUnsurveyed };
}
