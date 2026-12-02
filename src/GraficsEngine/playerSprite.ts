/**
 * Players drawn as animated top-down sprites (art plan phase 2, option B: the face goes to the name pill), following
 * the art preview (`fmproject-art-handoff/reference/preview-template.html`): gait with hysteresis and a stride that
 * grows with speed, turning by time, actions as chains of frames with fixed times. Pure: which atlas frame a player
 * shows, from how the drawn marker moves and from the engine's events. Drawing only: nothing reaches the engine.
 * Atlases in `src/example_data/assets/player` and `/keeper` (frames face −y, six layers each).
 */
import { mulberry32, seedFrom } from "@/Domain/rng";
import { kitsClash } from "@/Domain/matchday/matchKits";

export const SPRITE_LAYERS = ["socks", "shirt", "trim", "skin", "hair", "detail"] as const;
export type SpriteLayer = (typeof SPRITE_LAYERS)[number];

export const PLAYER_SPRITE = {
  /** The body's width in the 64 px frame: the body is drawn as wide as the marker. */
  BODY_PX: 38,
  ANCHOR: { x: 0.5, y: 0.55 },
  /** Gait (drawn yards per real second): idle below IDLE; walk → run above RUN_UP, run → walk below RUN_DOWN. */
  IDLE: 0.35,
  /** Idle → walk only above this (a little above IDLE, so a player shuffling at the edge doesn't flicker). */
  WALK_UP: 0.55,
  /** A gait is kept at least this long (real seconds) before it changes: the drawn speed moves in sim steps. */
  GAIT_HOLD_S: 0.3,
  RUN_UP: 3.1,
  RUN_DOWN: 2.2,
  /** Yards per cycle (8 frames, two steps): a run's grows with speed so the feet never slide. */
  WALK_CYCLE: 1.5,
  RUN_CYCLE: 1.65,
  RUN_CYCLE_PER_SPEED: 0.32,
  /** Turn rate: clamp(TURN_MAX − speed × TURN_SPEED, TURN_MIN, TURN_MAX) per second (exponential). */
  TURN_MAX: 9,
  TURN_MIN: 3.5,
  TURN_SPEED: 0.75,
  /** Velocity smoothing per second (exponential). */
  VEL_RATE: 12,
  /** A drawn jump longer than this (yards) is a teleport: no stride, no turn. */
  JUMP_YDS: 4,
  /** A defender (his team without the ball) this close to the ball (yards) retreats facing it instead of turning away. */
  BACKPEDAL_YDS: 22,
  /** Sprint (the longer stride): above SPRINT_UP drawn yards per second, until below SPRINT_DOWN. */
  SPRINT_UP: 5.6,
  SPRINT_DOWN: 4.8,
  /** A defender moving slowly this close to the ball (yards) shuffles side on, arms out. */
  JOCKEY_YDS: 9,
  /** Showy finishes: share of shots struck as a volley or a backheel, of headers at goal turned into a bicycle kick. */
  VOLLEY_SHARE: 0.12,
  BACKHEEL_SHARE: 0.04,
  BICYCLE_SHARE: 0.12,
  /** Share of the standing celebrations run with both arms up. */
  ARMS_UP_SHARE: 0.4,
  /** Goal celebrations of 12.x: share of the scorers who fly the airplane, who slide on the chest. */
  AIRPLANE_SHARE: 0.2,
  CHEST_SLIDE_SHARE: 0.15,
  /** A shot that missed with at least this danger (0..1) is a missed chance: the shooter reacts. */
  MISS_REACT_DANGER: 0.3,
  /** Share of the missed chances met with both hands on the head (the rest a punch in the air). */
  HANDS_HEAD_SHARE: 0.6,
  /** Skin tones and hair colours (the crowd's), picked per player. */
  SKIN: [0xf1c9a5, 0xe0ac83, 0xc68b5e, 0x9b6a42, 0x6f4527, 0x4a2c17],
  HAIR: [0x1b1410, 0x3a2616, 0x6b4423, 0xa8742f, 0xd8c08a, 0x2b2b2b, 0x777777],
  /** The keeper's trim (collar and cuffs). */
  KEEPER_TRIM: 0x1e1e22,
} as const;

/** One step of an action: a frame base name (`player-kick`, `keeper-dive-left-1`) and how long it shows (seconds). */
export type ActionStep = readonly [base: string, seconds: number];

/** The preview's chains (`act(p, ...)`); `side` only matters for the keeper's dive. */
export const THROW_IN_HOLD = "player-throw-in";
/** Share of goals celebrated with a knee slide. */
export const KNEE_SLIDE_SHARE = 0.35;
export function actionChain(kind: SpriteActionKind, side: "left" | "right" = "left"): readonly ActionStep[] {
  switch (kind) {
    case "kick": return [["player-kick-wind", 0.11], ["player-kick", 0.15], ["player-kick-follow", 0.3]];
    case "pass": return [["player-pass", 0.3]];
    case "throw": return [["keeper-throw", 0.45]];
    case "header": return [["player-header", 0.3], ["player-header-land", 0.2]];
    case "tackle": return [["player-tackle", 0.35], ["player-slide-end", 0.45]];
    case "tackleStand": return [["player-tackle-stand", 0.35]];
    case "fall": return [["player-foul-fall", 0.4], ["player-down", 0.8]];
    case "appeal": return [["player-tackle-stand", 0.4], ["player-appeal", 1.4]];
    case "receive": return [["player-receive", 0.22]];
    case "injured": return [["player-down", 0.5], ["player-injured", 2.5]];
    case "celebrate": return [["player-celebrate", 0.4], ["player-fist", 0.4], ["player-celebrate", 0.4], ["player-fist", 0.4], ["player-celebrate", 0.4]];
    case "dive": {
      const d = `keeper-dive-${side}`;
      return [[`${d}-0`, 0.09], [`${d}-1`, 0.1], [d, 0.31], [`${d}-3`, 0.15], [`${d}-sprawl`, 0.3], [`${d}-up`, 0.45]];
    }
    case "catch": return [["keeper-catch", 0.5], ["keeper-hold", 0.4]];
    case "punch": return [["keeper-punch", 0.4]];
    case "throwGo": return [["player-throw-go", 0.35]];
    case "kneeSlide": return [["player-knee-slide", 1.1], ["player-celebrate", 0.4], ["player-fist", 0.4]];
    case "volley": return [["player-volley-wind", 0.12], ["player-volley", 0.16], ["player-volley-follow", 0.32]];
    case "bicycle": return [["player-bicycle-jump", 0.14], ["player-bicycle", 0.3], ["player-bicycle-land", 0.5]];
    case "backheel": return [["player-backheel", 0.36]];
    case "roulette": return [["player-spin-a", 0.18], ["player-spin-b", 0.18], ["player-spin-a", 0.14]];
    case "stepover": {
      const [a, b] = side === "left" ? ["left", "right"] : ["right", "left"];
      return [[`player-feint-${a}`, 0.17], [`player-feint-${b}`, 0.17]];
    }
    case "chest": return [["player-chest", 0.32]];
    case "armsUp": return [["player-arms-up", 1.3], ["player-fist", 0.4], ["player-arms-up", 0.5]];
    case "smother": return [["keeper-smother", 0.6], ["keeper-hold", 0.4]];
    case "tipOver": return [["keeper-tip-over", 0.45], ["keeper-ready", 0.2]];
    case "collect": return [["keeper-collect", 0.35], ["keeper-hold", 0.4]];
    case "goalKick": return [["keeper-kick-wind", 0.12], ["keeper-kick", 0.16], ["keeper-kick-follow", 0.3]];
    // Visual of the 90-minute engine (part 2): a chip is scooped under the ball (a short swing, no volley follow-through);
    // a beaten player stumbles and gets up; a keeper who spills the ball has it in his hands, then it is gone.
    case "chip": return [["player-kick-wind", 0.1], ["player-pass", 0.22], ["player-kick-follow", 0.26]];
    case "stumble": return [["player-foul-fall", 0.22], ["player-tackle-stand", 0.3]];
    case "spill": return [["keeper-catch", 0.25], ["keeper-ready", 0.35]];
    // Moves of 12.x: shielding (side on, the arm against the marker) and turning out of it, the jump of an aerial duel
    // and the headed clearance, the block, a missed chance, and three celebrations.
    case "shield": return [[side === "left" ? "player-shield" : "player-shield-r", 0.9]];
    case "shieldTurn": return [[side === "left" ? "player-shield" : "player-shield-r", 0.25], ["player-shield-turn", 0.35]];
    case "aerialJump": return [["player-aerial-jump", 0.45], ["player-header-land", 0.2]];
    case "headClear": return [["player-aerial-jump", 0.15], ["player-head-clear", 0.32], ["player-header-land", 0.2]];
    case "block": return [[side === "left" ? "player-block" : "player-block-r", 0.45], ["player-tackle-stand", 0.2]];
    case "handsHead": return [["player-hands-head", 1.4]];
    case "punchAir": return [["player-fist", 0.5], ["player-tackle-stand", 0.15], ["player-fist", 0.45]];
    case "airplane": return [["player-airplane", 0.6], ["player-airplane-r", 0.6], ["player-airplane", 0.5]];
    case "chestSlide": return [["player-chest-slide", 1.2], ["player-celebrate", 0.4], ["player-fist", 0.4]];
    case "hug": return [["player-hug", 1.6]];
  }
}

export type SpriteActionKind =
  | "kick" | "pass" | "throw" | "header" | "tackle" | "tackleStand" | "fall" | "appeal" | "receive" | "injured"
  | "celebrate" | "dive" | "catch" | "punch" | "throwGo" | "kneeSlide"
  | "volley" | "bicycle" | "backheel" | "roulette" | "stepover" | "chest" | "armsUp"
  | "smother" | "tipOver" | "collect" | "goalKick"
  | "chip" | "stumble" | "spill"
  | "shield" | "shieldTurn" | "aerialJump" | "headClear" | "block" | "handsHead" | "punchAir" | "airplane" | "chestSlide" | "hug";

/** Actions whose `side` (+1 right, −1 left in the figure's own frame) picks the mirrored frames. */
const SIDED_ACTIONS: ReadonlySet<SpriteActionKind> = new Set(["stepover", "shield", "shieldTurn", "block"]);

/**
 * How a goal is celebrated (figures): a knee slide, the airplane, a slide on the chest, both arms up or the plain
 * celebration. `slide` / `roll` 0..1, stable per scorer and moment.
 */
export function goalCelebrationKind(slide: number, roll: number, moves: boolean): SpriteActionKind {
  if (slide < KNEE_SLIDE_SHARE) return "kneeSlide";
  if (!moves) return "celebrate";
  const S = PLAYER_SPRITE;
  if (roll < S.AIRPLANE_SHARE) return "airplane";
  if (roll < S.AIRPLANE_SHARE + S.CHEST_SLIDE_SHARE) return "chestSlide";
  return roll < S.AIRPLANE_SHARE + S.CHEST_SLIDE_SHARE + S.ARMS_UP_SHARE ? "armsUp" : "celebrate";
}

/** Frames drawn with the figure's back to where he faces (he strikes a bicycle kick with his back to goal). */
const TURNED_FRAMES: ReadonlySet<string> = new Set(["player-bicycle-jump", "player-bicycle", "player-bicycle-land"]);

/**
 * How a shot is struck (figures): mostly the plain kick; some volleys and backheels, and a bicycle kick for some
 * headers at goal. `roll` 0..1, stable per player and moment.
 */
export function finishKind(header: boolean, roll: number): SpriteActionKind {
  const S = PLAYER_SPRITE;
  if (header) return roll < S.BICYCLE_SHARE ? "bicycle" : "header";
  if (roll < S.VOLLEY_SHARE) return "volley";
  return roll < S.VOLLEY_SHARE + S.BACKHEEL_SHARE ? "backheel" : "kick";
}

export interface SpriteAction {
  playerId: number;
  kind: SpriteActionKind;
  startedAt: number;
  /** Keeper dive side in engine y: +1 = toward +y, −1 = toward −y (turned into left / right when drawn). */
  side: 1 | -1;
}

export function actionDuration(kind: SpriteActionKind): number {
  return actionChain(kind).reduce((t, [, s]) => t + s, 0);
}

/** Per-player motion state of the drawing. */
export interface SpriteMotion {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Facing (radians, screen space, 0 = +x). */
  angle: number;
  gait: "idle" | "walk" | "run";
  /** Cycle position 0..1 (8 frames). */
  phase: number;
  /** Running flat out (the longer stride); absent = no. */
  sprint?: boolean;
  /** Real seconds since the gait last changed; absent = long enough. */
  held?: number;
}

export function newMotion(x: number, y: number, angle = -Math.PI / 2): SpriteMotion {
  return { x, y, vx: 0, vy: 0, angle, gait: "idle", phase: 0 };
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

function turn(angle: number, to: number, dt: number, rate: number): number {
  const d = Math.atan2(Math.sin(to - angle), Math.cos(to - angle));
  return angle + d * Math.min(1, dt * rate);
}

/**
 * Whether a player retreats facing the ball (`stepMotion` `backpedal`): the keeper always; a field player when his team
 * defends and the ball is within `BACKPEDAL_YDS` (he jockeys the attacker). Farther away he turns and runs.
 */
export function backpedals(isKeeper: boolean, defending: boolean, distToBall: number): boolean {
  return isKeeper || (defending && distToBall <= PLAYER_SPRITE.BACKPEDAL_YDS);
}

/**
 * The motion after a frame: `pos` the drawn position (yards, screen orientation: already mirrored), `dt` real
 * seconds (0 while paused), `look` where an idle player faces (the ball). `backpedal` (the keeper): moving away
 * from `look` he keeps facing it instead of turning his back on the play.
 */
export function stepMotion(m: SpriteMotion, pos: { x: number; y: number }, dt: number, look: { x: number; y: number } | null, backpedal = false, engineSprint?: boolean): SpriteMotion {
  const S = PLAYER_SPRITE;
  const dx = pos.x - m.x, dy = pos.y - m.y;
  if (Math.hypot(dx, dy) > S.JUMP_YDS) return { ...m, x: pos.x, y: pos.y, vx: 0, vy: 0, gait: "idle" };
  if (dt <= 0) return { ...m, x: pos.x, y: pos.y };
  const k = Math.min(1, dt * S.VEL_RATE);
  const vx = m.vx + (dx / dt - m.vx) * k;
  const vy = m.vy + (dy / dt - m.vy) * k;
  const sp = Math.hypot(vx, vy);
  const wanted = m.gait === "idle"
    ? (sp > S.RUN_UP ? "run" : sp > S.WALK_UP ? "walk" : "idle")
    : sp < S.IDLE ? "idle" : m.gait === "run" ? (sp < S.RUN_DOWN ? "walk" : "run") : (sp > S.RUN_UP ? "run" : "walk");
  const heldFor = (m.held ?? S.GAIT_HOLD_S) + dt;
  const gait = wanted !== m.gait && heldFor < S.GAIT_HOLD_S ? m.gait : wanted;
  const held = gait === m.gait ? Math.min(heldFor, S.GAIT_HOLD_S) : 0;
  const rate = clamp(S.TURN_MAX - sp * S.TURN_SPEED, S.TURN_MIN, S.TURN_MAX);
  let angle = m.angle;
  const toLook = look ? { x: look.x - pos.x, y: look.y - pos.y } : null;
  const retreating = backpedal && toLook !== null && Math.hypot(toLook.x, toLook.y) > 0.5 && vx * toLook.x + vy * toLook.y < 0;
  if (retreating) angle = turn(angle, Math.atan2(toLook.y, toLook.x), dt, rate);
  else if (gait !== "idle") angle = turn(angle, Math.atan2(vy, vx), dt, rate);
  else if (look && Math.hypot(look.x - pos.x, look.y - pos.y) > 0.5) angle = turn(angle, Math.atan2(look.y - pos.y, look.x - pos.x), dt, S.TURN_MIN);
  const cycle = gait === "run" ? S.RUN_CYCLE + S.RUN_CYCLE_PER_SPEED * sp : S.WALK_CYCLE;
  const phase = gait === "idle" ? m.phase : (m.phase + (sp / cycle) * dt) % 1;
  // The engine's own sprint flag when it has one (`GamePlayer.sprint`); else the drawn speed with a little hysteresis.
  const sprint = gait === "run" && (engineSprint ?? (m.sprint ? sp > S.SPRINT_DOWN : sp > S.SPRINT_UP));
  return { x: pos.x, y: pos.y, vx, vy, angle, gait, phase, held, ...(sprint ? { sprint } : {}) };
}

/** Adds an action; a new one replaces the player's running one. */
export function addAction(list: readonly SpriteAction[], a: Omit<SpriteAction, "startedAt">, now: number): SpriteAction[] {
  return [...list.filter((x) => x.playerId !== a.playerId), { ...a, startedAt: now }];
}

export function liveActions(list: readonly SpriteAction[], now: number): SpriteAction[] {
  return list.filter((a) => now < a.startedAt + actionDuration(a.kind));
}

/** Which atlas a frame name lives in. */
export type SpriteAtlas = "player" | "keeper";

export interface SpritePose {
  atlas: SpriteAtlas;
  /** Frame base name (`player-run-03`); the layer file is `${base}-${layer}.png`. */
  base: string;
  /** The frame is drawn turned half a circle (see `TURNED_FRAMES`). */
  turned?: true;
}

const poseFor = (base: string): SpritePose => ({
  atlas: base.startsWith("keeper-") ? "keeper" : "player", base, ...(TURNED_FRAMES.has(base) ? { turned: true as const } : {}),
});

const cycleFrame = (phase: number) => String((Math.floor(phase * 8) % 8) + 1).padStart(2, "0");

/**
 * The frame a player shows: a running action wins (its step at `now`; `diveSide` the drawn side of a dive), else
 * idle / walk / run by the gait (an idle keeper stands ready). `jockey`: a defender close to the ball.
 */
export function poseOf(m: SpriteMotion, action: SpriteAction | null, now: number, keeper: boolean, diveSide: "left" | "right" = "left", hold?: string, jockey = false): SpritePose {
  if (action) {
    let t = now - action.startedAt;
    // A step-over, a shield and a block go to the side the action carries; a dive to the drawn side.
    const chain = actionChain(action.kind, SIDED_ACTIONS.has(action.kind) ? (action.side > 0 ? "right" : "left") : diveSide);
    for (const [base, s] of chain) {
      if (t < s) return poseFor(base);
      t -= s;
    }
    return poseFor(chain[chain.length - 1]![0]);
  }
  // A held set-piece pose (the ball over the head at a throw-in, art phase 5).
  if (hold) return poseFor(hold);
  if (m.gait === "idle") return keeper ? poseFor("keeper-ready") : poseFor("player-idle");
  // A keeper moving slowly shuffles sideways, facing the play.
  if (keeper && m.gait === "walk") return poseFor(`keeper-side-${cycleFrame(m.phase)}`);
  // A defender facing the man on the ball up close: side on, arms out.
  if (jockey && !keeper && m.gait === "walk") return poseFor(`player-jockey-${cycleFrame(m.phase)}`);
  if (m.gait === "run" && m.sprint) return poseFor(`player-sprint-${cycleFrame(m.phase)}`);
  return poseFor(`player-${m.gait}-${cycleFrame(m.phase)}`);
}

/** Skin tone and hair colour of a player, stable by his roster id. */
export function spriteLook(rosterId: string): { skin: number; hair: number } {
  const r = mulberry32(seedFrom(`sprite:${rosterId}`));
  const S = PLAYER_SPRITE;
  return { skin: S.SKIN[Math.floor(r() * S.SKIN.length)]!, hair: S.HAIR[Math.floor(r() * S.HAIR.length)]! };
}

/** Relative luminance 0..1 of a 0xRRGGBB colour. */
export function colorLuma(c: number): number {
  return (0.2126 * ((c >> 16) & 255) + 0.7152 * ((c >> 8) & 255) + 0.0722 * (c & 255)) / 255;
}

/**
 * Colour of the ground ring under a figure: the kit, or, for a kit too dark to show on the grass, the club's second
 * colour (a light grey when that one is dark too).
 */
export function groundRingColor(kit: number, second: number, darkLuma: number, fallback: number, avoid?: number): number {
  if (colorLuma(kit) >= darkLuma) return kit;
  if (colorLuma(second) < darkLuma) return fallback;
  // A dark kit never borrows a second colour the other side already wears (both rings would look the same).
  const hex = (c: number) => `#${c.toString(16).padStart(6, "0")}`;
  return avoid !== undefined && kitsClash(hex(second), hex(avoid)) ? fallback : second;
}

/** Sprite scale so the body is as wide as the marker (`markerR` px radius). */
export function spriteScale(markerR: number): number {
  return (2 * markerR) / PLAYER_SPRITE.BODY_PX;
}
