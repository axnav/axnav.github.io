// Free-throw physics. No randomness: the same power always gives the same shot.
export const CW = 240;
export const CHH = 140;
export const GROUND = 120;
export const BALL_R = 4.5;
export const RIM_Y = 58;
export const RIM_FRONT = 182;
export const RIM_BACK = 204;
export const BOARD_X = 205;
export const BOARD_W = 3;
export const BOARD_TOP = 30;
export const BOARD_BOTTOM = 70;
export const RELEASE: [number, number] = [54, 76];
const G = 300;
const ANGLE = (58 * Math.PI) / 180;
const RIM_PIN = 1.6;

/** The launch speed that sends the ball through the middle of the hoop. */
const IDEAL_V = (() => {
  const dx = (RIM_FRONT + RIM_BACK) / 2 - RELEASE[0];
  const up = RELEASE[1] - RIM_Y;
  return Math.sqrt((G * dx * dx) / (2 * Math.cos(ANGLE) ** 2 * (dx * Math.tan(ANGLE) - up)));
})();
/** Meter position (0 to 1) that gives the ideal shot. */
export const SWEET = 0.55;
const V_MIN = IDEAL_V * 0.35;
const V_MAX = V_MIN + (IDEAL_V - V_MIN) / SWEET;
/** Seconds to fill the meter from empty to full. */
export const FILL_TIME = 1.7;

export interface Shot {
  /** Ball centre every 1/120 s. */
  path: [number, number][];
  made: boolean;
  /** Where the ball first met the rim or board, if it did. */
  touched: boolean;
  /** Short, long or on target, by where the ball came down. */
  verdict: 'short' | 'long' | 'good';
}

export function simulate(power: number): Shot {
  const v = V_MIN + Math.min(1, Math.max(0, power)) * (V_MAX - V_MIN);
  let [x, y] = RELEASE;
  let vx = v * Math.cos(ANGLE);
  let vy = -v * Math.sin(ANGLE);
  const dt = 1 / 120;
  const path: [number, number][] = [[x, y]];
  let made = false;
  let touched = false;
  let crossX: number | null = null;
  const pins: [number, number][] = [[RIM_FRONT, RIM_Y], [RIM_BACK, RIM_Y]];
  for (let i = 0; i < 120 * 6; i++) {
    const py = y;
    vy += G * dt;
    x += vx * dt;
    y += vy * dt;
    // Backboard.
    if (x + BALL_R > BOARD_X && x - BALL_R < BOARD_X + BOARD_W && y > BOARD_TOP - BALL_R && y < BOARD_BOTTOM + BALL_R && vx > 0) {
      x = BOARD_X - BALL_R;
      vx = -vx * 0.55;
      touched = true;
    }
    // Rim front and back.
    for (const [rx, ry] of pins) {
      const dx = x - rx;
      const dy = y - ry;
      const d = Math.hypot(dx, dy);
      if (d < BALL_R + RIM_PIN && d > 0) {
        const nx = dx / d;
        const ny = dy / d;
        x = rx + nx * (BALL_R + RIM_PIN);
        y = ry + ny * (BALL_R + RIM_PIN);
        const vn = vx * nx + vy * ny;
        if (vn < 0) {
          vx -= 1.5 * vn * nx;
          vy -= 1.5 * vn * ny;
          vx *= 0.96;
          touched = true;
        }
      }
    }
    if (crossX === null && py < RIM_Y && y >= RIM_Y && vy > 0) {
      crossX = x;
      if (x > RIM_FRONT && x < RIM_BACK) { made = true; vx *= 0.3; }
    }
    if (made && y > RIM_Y + 2) vx *= 0.97;
    path.push([x, y]);
    if (y > GROUND - BALL_R) break;
  }
  const mid = (RIM_FRONT + RIM_BACK) / 2;
  const verdict = made || (crossX !== null && Math.abs(crossX - mid) < 3) ? 'good' : (crossX ?? x) < mid ? 'short' : 'long';
  return { path, made, touched, verdict };
}
