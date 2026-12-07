// Drawing only: the world's state and the current screen in, pixels out. The 1280x720 sector
// is scaled to fit the window and centred, the margin filled with the backdrop colour. Flat
// canvas shapes and text for the starfield, planets, ship, HUD and panels. Text that holds a
// number is rebuilt only when the number changes, so a frame allocates nothing.
import { FIELD, FONT, FUEL, HULL, LOG_LINES, PALETTE, SCAN, STATION } from './config.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** The panel's width; its height grows with its lines: room for the title, the lines and the prompt. */
const PANEL = { width: 720, top: 134, line: 34, bottom: 70 };

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

function formatTime(seconds) {
  const total = Math.floor(seconds);
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${rest < 10 ? '0' : ''}${rest}`;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const oreLabel = cachedLabel('ORE ');
  const surveyLabel = cachedLabel('');
  const finalLabel = cachedLabel('Ore ');
  const bestLabel = cachedLabel('Best ');

  // The starfield is fixed for the life of the page: 150 stars and three nebulae, laid out
  // once from a seeded random so every load paints the same sky.
  const starRandom = createRandom(20261204);
  const stars = [];
  for (let index = 0; index < 150; index += 1) {
    stars.push({ x: starRandom() * FIELD.width, y: starRandom() * FIELD.height, r: 0.6 + starRandom() * 1.6, phase: starRandom() * Math.PI * 2 });
  }
  const nebulae = [
    { x: 260, y: 180, r: 210, color: PALETTE.nebulaA },
    { x: 1010, y: 330, r: 240, color: PALETTE.nebulaB },
    { x: 640, y: 560, r: 190, color: PALETTE.nebulaC },
  ];

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function bar(x, y, width, height, fraction, color) {
    context.fillStyle = 'rgba(255,255,255,0.12)';
    context.fillRect(x, y, width, height);
    context.fillStyle = color;
    context.fillRect(x, y, Math.max(0, Math.min(1, fraction)) * width, height);
  }

  function drawSky(now) {
    context.fillStyle = PALETTE.sky;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const nebula of nebulae) {
      context.fillStyle = nebula.color;
      context.beginPath();
      context.arc(nebula.x, nebula.y, nebula.r, 0, Math.PI * 2);
      context.fill();
    }
    for (const star of stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(now * 1.7 + star.phase);
      context.globalAlpha = twinkle;
      context.fillStyle = PALETTE.star;
      context.beginPath();
      context.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawPlanet(planet, now) {
    // A ringed world gets its ring first, behind the disc.
    if (planet.ring) {
      context.strokeStyle = 'rgba(238, 241, 245, 0.45)';
      context.lineWidth = 4;
      context.beginPath();
      context.ellipse(planet.x, planet.y, planet.radius * 1.55, planet.radius * 0.42, -0.35, 0, Math.PI * 2);
      context.stroke();
    }
    context.fillStyle = planet.color;
    context.beginPath();
    context.arc(planet.x, planet.y, planet.radius, 0, Math.PI * 2);
    context.fill();
    // A darker limb on the lower right, and three crater dots fixed by the planet's position.
    context.fillStyle = 'rgba(0, 0, 0, 0.22)';
    context.beginPath();
    context.arc(planet.x + planet.radius * 0.3, planet.y + planet.radius * 0.32, planet.radius * 0.62, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(0, 0, 0, 0.18)';
    const craters = [[-0.35, -0.2, 0.16], [0.2, -0.35, 0.12], [0.05, 0.3, 0.14]];
    for (const [cx, cy, cr] of craters) {
      context.beginPath();
      context.arc(planet.x + cx * planet.radius, planet.y + cy * planet.radius, cr * planet.radius, 0, Math.PI * 2);
      context.fill();
    }
    context.textBaseline = 'alphabetic';
    text(planet.name, planet.x, planet.y - planet.radius - 10, 20, PALETTE.text, 'center');
    if (planet.surveyed) {
      text(`✓ ${planet.resource}`, planet.x, planet.y + planet.radius + 24, 17, PALETTE.fuel, 'center');
    } else {
      text(planet.resource, planet.x, planet.y + planet.radius + 24, 17, PALETTE.muted, 'center');
    }
  }

  function drawStation(state, now) {
    const blink = 0.5 + 0.5 * Math.sin(now * 3);
    context.fillStyle = PALETTE.station;
    context.beginPath();
    context.arc(STATION.x, STATION.y, STATION.radius, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.backdrop;
    context.beginPath();
    context.arc(STATION.x, STATION.y, STATION.radius * 0.55, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 0.4 + 0.6 * blink;
    context.fillStyle = '#fff2c0';
    context.beginPath();
    context.arc(STATION.x, STATION.y, 5, 0, Math.PI * 2);
    context.fill();
    context.globalAlpha = 1;
    context.textBaseline = 'alphabetic';
    text('Wayfinder Station', STATION.x, STATION.y + STATION.radius + 22, 17, PALETTE.muted, 'center');
    const ship = state.ship;
    const near = Math.hypot(ship.x - STATION.x, ship.y - STATION.y) < FUEL.refillRange;
    if (near && ship.fuel < FUEL.max) {
      context.strokeStyle = PALETTE.fuel;
      context.lineWidth = 2;
      context.setLineDash([6, 6]);
      context.beginPath();
      context.arc(STATION.x, STATION.y, FUEL.refillRange, 0, Math.PI * 2);
      context.stroke();
      context.setLineDash([]);
      text('REFUELLING', STATION.x, STATION.y - FUEL.refillRange - 10, 17, PALETTE.fuel, 'center');
    }
  }

  function drawAsteroid(rock) {
    context.fillStyle = PALETTE.asteroid;
    context.beginPath();
    const points = 7;
    for (let index = 0; index < points; index += 1) {
      const angle = rock.angle + (index / points) * Math.PI * 2;
      const wobble = 0.78 + 0.22 * Math.sin(index * 2.7 + rock.radius);
      const px = rock.x + Math.cos(angle) * rock.radius * wobble;
      const py = rock.y + Math.sin(angle) * rock.radius * wobble;
      if (index === 0) context.moveTo(px, py);
      else context.lineTo(px, py);
    }
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.asteroidDark;
    context.beginPath();
    context.arc(rock.x - rock.radius * 0.25, rock.y - rock.radius * 0.2, rock.radius * 0.28, 0, Math.PI * 2);
    context.fill();
  }

  function drawShip(state, now) {
    const ship = state.ship;
    // Blink while invulnerable after a hit: hidden on every other tenth of a second.
    if (ship.invulnerable === 0 || Math.floor(ship.invulnerable * 10) % 2 === 1) {
      context.save();
      context.translate(ship.x, ship.y);
      context.rotate(ship.angle);
      if (ship.thrusting) {
        const flame = 16 + 6 * Math.sin(now * 30);
        context.fillStyle = PALETTE.flame;
        context.beginPath();
        context.moveTo(-13, -6);
        context.lineTo(-13 - flame, 0);
        context.lineTo(-13, 6);
        context.closePath();
        context.fill();
      }
      context.fillStyle = PALETTE.ship;
      context.beginPath();
      context.moveTo(18, 0);
      context.lineTo(-11, -10);
      context.lineTo(-5, 0);
      context.lineTo(-11, 10);
      context.closePath();
      context.fill();
      context.fillStyle = PALETTE.scan;
      context.beginPath();
      context.arc(8, 0, 3, 0, Math.PI * 2);
      context.fill();
      context.restore();
    }
    // The scan ring around the planet being surveyed, filling as the scan completes.
    const target = state.scanTarget;
    if (target !== null) {
      const range = target.radius + SCAN.range;
      context.strokeStyle = 'rgba(123, 224, 255, 0.35)';
      context.lineWidth = 2;
      context.setLineDash([8, 8]);
      context.beginPath();
      context.arc(target.x, target.y, range, 0, Math.PI * 2);
      context.stroke();
      context.setLineDash([]);
      if (target.scan > 0) {
        context.strokeStyle = PALETTE.scan;
        context.lineWidth = 5;
        context.beginPath();
        context.arc(target.x, target.y, range, -Math.PI / 2, -Math.PI / 2 + target.scan * Math.PI * 2);
        context.stroke();
      }
      context.textBaseline = 'alphabetic';
      text(target.scan > 0 ? `SCANNING ${Math.round(target.scan * 100)}%` : 'HOLD SPACE TO SCAN', target.x, target.y + range + 26, 18, PALETTE.scan, 'center');
    }
  }

  function drawField(state, now) {
    drawSky(now);
    for (const planet of state.planets) drawPlanet(planet, now);
    drawStation(state, now);
    for (const rock of state.asteroids) drawAsteroid(rock);
    drawShip(state, now);
  }

  function drawHud(state) {
    const ship = state.ship;
    context.textBaseline = 'top';
    // Label, bar, then the number to the bar's right: the number never hides behind the bar.
    text('FUEL', 24, 16, 22, ship.fuel <= FUEL.lowAt ? PALETTE.warn : PALETTE.text, 'left');
    bar(96, 20, 150, 16, ship.fuel / FUEL.max, ship.fuel <= FUEL.lowAt ? PALETTE.warn : PALETTE.fuel);
    text(String(Math.round(ship.fuel)), 254, 16, 22, ship.fuel <= FUEL.lowAt ? PALETTE.warn : PALETTE.text, 'left');
    text('HULL', 24, 46, 22, PALETTE.text, 'left');
    bar(96, 50, 150, 16, ship.hull / HULL.max, PALETTE.hull);
    text(String(Math.round(ship.hull)), 254, 46, 22, PALETTE.text, 'left');
    text(oreLabel(state.ore), FIELD.width - 24, 16, 24, PALETTE.ore, 'right');
    text(surveyLabel(`${state.surveyed}/5 surveyed`), FIELD.width - 24, 46, 22, PALETTE.text, 'right');
    // The objective line, centred: what to do next.
    const target = state.planets.find((planet) => !planet.surveyed);
    const objective = state.won
      ? 'Sector surveyed!'
      : ship.fuel <= FUEL.lowAt
        ? 'Fuel low — return to Wayfinder Station'
        : target
          ? `Next: survey ${target.name} — ${target.resource}`
          : '';
    text(objective, FIELD.width / 2, 16, 22, PALETTE.muted, 'center');
    // The survey log, bottom right: the last few things that happened.
    const lines = state.log.slice(-LOG_LINES);
    context.fillStyle = 'rgba(10, 14, 28, 0.72)';
    const logWidth = 430;
    const logHeight = 26 + lines.length * 22;
    context.fillRect(FIELD.width - logWidth - 16, FIELD.height - logHeight - 14, logWidth, logHeight);
    context.textBaseline = 'top';
    text('SURVEY LOG', FIELD.width - logWidth - 16 + 12, FIELD.height - logHeight - 14 + 6, 15, PALETTE.muted, 'left');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width - logWidth - 16 + 12, FIELD.height - logHeight - 14 + 28 + index * 22, 16, PALETTE.text, 'left');
    }
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 78, 48, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 20, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 40, 24, PALETTE.ore, 'center');
  }

  const TITLE_LINES = [
    'Pilot the survey ship Wayfinder across the sector.',
    'Survey all 5 planets: fly close, hold SPACE to scan.',
    'Thrust with WASD or arrows. Refuel at the station.',
    'Dodge the drifting rocks.',
    '',
  ];
  const PAUSED_LINES = ['The asteroids will wait for you.'];

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best, now) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawField(state, now);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[4] = bestLabel(best);
      drawPanel('Starlight Survey', TITLE_LINES, 'Press Space or click to launch');
      return;
    }
    drawHud(state);
    if (screen === SCREEN_PAUSED) drawPanel('Paused', PAUSED_LINES, 'Press P to resume');
    else if (screen === SCREEN_OVER) {
      const lines = state.won
        ? [`${finalLabel(state.ore)}  ·  Planets ${state.surveyed}/5  ·  Time ${formatTime(state.elapsed)}`, bestLabel(best)]
        : [state.overReason === 'fuel' ? 'Out of fuel — the Wayfinder drifts dark.' : 'Hull breached by an asteroid.', `${finalLabel(state.ore)}  ·  Planets ${state.surveyed}/5  ·  ${bestLabel(best)}`];
      drawPanel(state.won ? 'Sector Surveyed!' : 'Mission Failed', lines, 'Press Space or click to fly again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
