import type { GameState, TeamId, SetPieceGoalKind, LooseBallCause, BackLineMode } from '@/GameEngine/types';

/** What put the ball behind for a corner (`cornerAwarded`). */
export type CornerSource = 'save' | 'deflection' | 'cross_block' | 'cross_clearance' | 'tackle' | 'loose' | 'other';

/** Payload of the three decision telemetry events. */
/** What the ball holder's mind did on one fresh decision (`decisions.md` → phase 3; `HOLDER` on only). */
export interface HolderMindEvent {
  playerId: number;
  team: TeamId;
  /** A new window was rolled. */
  fresh: boolean;
  lapse: boolean;
  release: boolean;
  /** Open pass options (pass score ≥ `HOLDER_MIND.OPEN_PASS`). */
  openOptions: number;
  /** Metres to the centre of the goal he attacks. */
  distM: number;
  simple: boolean;
  widen: number;
  longShotRange: number;
  mood: 'good' | 'normal' | 'bad';
  pressure: number;
  pN: number;
  /** Rolls on FM's 100 scale. */
  rolls: { decisions: number; composure: number; flair: number };
  sigma: number;
  trueScores: Record<string, number>;
  perceived: Record<string, number>;
  trueBest: string;
  picked: string;
  offArgmax: boolean;
}

export interface DecisionTelemetryEvent {
  playerId: number;
  team: TeamId;
  family: 'holder' | 'offBall' | 'defense';
  /** Action (holder) or intent (off-ball, defence) actually picked. */
  chosen: string;
  /** The `PlayerDecision` type it became (holder: = chosen; off-ball: support_run / create_space / idle). */
  decision: string;
  /** Every option's score (holder: compressed action scores; off-ball / defence: intent scores). */
  scores: Record<string, number>;
  /** Option with the top score (can differ from `chosen`: the holder's low-score fallback). */
  argmax: string;
  /** Top score minus the second (Infinity with a single option). */
  margin: number;
  /** Situation bucket 0..11 (`DecisionTelemetry.situationBucket`). */
  bucket: number;
  /** FM pressure scalar on the ball holder at the ball (`Pressure.ts`), raw. */
  pressure: number;
  /** `GameState.matchTime` of the tick. */
  t: number;
}

/** All game events the engine can emit. Add new ones here as the engine grows. */
export interface GameEvents {
  /** Emitted whenever possession or pass state changes significantly. */
  stateChanged: GameState;
  /** End of every `tickState` step (`highlights.md`): the new state, the step's sim seconds and the ball. */
  simStep: { state: GameState; dt: number; ball: { x: number; y: number } };
  /** Emitted the moment a goal is scored. */
  /** `fromX/fromY` = shot point (the spot for a penalty), `goalX` = attacked goal line, `minute` = `matchMinute` (data only, awards). */
  goalScored: { team: TeamId; score: { A: number; B: number }; scorerId: number; assistId?: number; header?: boolean; setPiece?: SetPieceGoalKind; fromX: number; fromY: number; goalX: number; minute: number };
  /** Emitted when a shot resolves (goal or save/miss), with full probability breakdown. */
  /**
   * `danger` 0..1: how close it was to going in (stage 7: 1 for a goal, 1 − the stop chance for a save, near misses by
   * how wide; the old dice path: its goal chance). `outcome` (stage 7): what the ball did.
   */
  shotResolved: {
    player: number; xg: number; danger: number; isGoal: boolean; inPosts: boolean; fromX: number; fromY: number; toX: number; toY: number;
    outcome?: 'goal' | 'saved' | 'wide' | 'over' | 'woodwork';
  };
  /** Stage 7 (`shot-and-save.md`): a shot struck — technique, launch speed, aim, error drawn, planned blockers. */
  shotLaunched: {
    player: number; team: TeamId; technique: import('@/GameEngine/types').ShotTechnique; speedMs: number; vzMs: number;
    aimY: number; aimZ: number; errDeg: number; distance: number; onTarget: boolean; blockers: number;
    /** Stage 9: distance (m) from the strike point to the goal centre, and struck from outside the box. */
    fromM?: number; outsideBox?: boolean;
  };
  /** Stage 7: a defender in the way sent the shot on (it keeps flying). */
  shotDeflected: { player: number; blockerId: number };
  /** Stage 7: the shot hit the post or the bar. */
  shotWoodwork: { player: number; team: TeamId; part: 'post' | 'bar' };

  // ── Pass events ──────────────────────────────────────────────────────────
  /** Emitted when the holder starts a pass. */
  passAttempted: { player: number; toId: number; distance: number };
  /** Emitted when the receiver collects the pass successfully. */
  passCompleted:  { player: number; toId: number };
  /** Emitted when an opponent intercepts the pass in flight. */
  passFailed:     { player: number; toId: number };
  /** Stage 4b (`fm-numbers.md`): the launch error missed the receiver; the ball runs loose. */
  passMissed:     { player: number; toId: number; distance: number };
  /** Stage 4b: the holder holds the ball or turns (a carry step of that kind starts). */
  holderStep:     { playerId: number; team: TeamId; step: 'hold' | 'turn' | 'sprint' | 'byline' | 'spin' | 'flag' };
  /** Stage 8 (`holder-choice.md`): one FM holder decision — the chosen category (0 pass, 1 kick, 2 turn, 3 hold,
   *  4 carry) and kind, how many candidates were offered, vetoed (risk 100) and compressed, and a decisions lapse. */
  holderChoice:   { playerId: number; team: TeamId; cat: 0 | 1 | 2 | 3 | 4; kind: string; candidates: number; vetoed: number; compressed: number; lapse: boolean };
  /** Stage 8, debug only: every candidate of the decision (value, multiplier, risk, raw and final score, veto). */
  holderCandidates: {
    playerId: number; playerName: string; lapse: boolean; chosen: number;
    candidates: { cat: 0 | 1 | 2 | 3 | 4; kind: string; label: string; value: number; mult: number; risk: number; raw: number; score: number; vetoed: boolean; compressed: boolean }[];
  };
  /**
   * Emitted at kick time when the chosen pass earned a positive far-flank
   * (switch-of-play) bonus. Derived generically from the active intent's
   * `passTarget` descriptor — never by naming an intent — so the counter
   * tracks "switch passes played" without re-deriving the geometry.
   */
  switchPlayPass: { player: number; toId: number };

  // ── Through-ball events ──────────────────────────────────────────────────
  /** Emitted when the holder plays a through ball. `toX`/`toY` is the landing point (post-error). */
  throughBallStarted:      { player: number; toX: number; toY: number; intendedRunnerId: number | null };
  /** Emitted when the through ball lands and becomes a loose ball — players continue sprinting until one arrives. */
  looseBallStarted:        { x: number; y: number; fromPasserId: number };
  /** Emitted when an attacker collects the loose ball. `winnerId` may differ from intendedRunnerId. */
  throughBallCompleted:    { player: number; winnerId: number; intendedRunnerId: number | null };
  /** Emitted when an opponent intercepts the through ball mid-flight. */
  throughBallLostInFlight: { player: number; interceptorId: number };
  /** Emitted when a defender collects the loose ball at landing (Phase 3) or wins the race (Phase 5). */
  throughBallLostInRace:   { player: number; defenderWinnerId: number };
  /** Emitted when a contested loose-ball duel resolves against the through-ball team (Phase 5). */
  throughBallLostInDuel:   { player: number; defenderWinnerId: number };
  /** Emitted whenever any player wins a contested loose ball — counts both intended and unexpected runners. */
  looseBallWon:            { winnerId: number; team: TeamId; fromPasserId: number };
  /** Emitted when chasers are committed to a through ball — debug-only payload for the /test sprint-path overlay. */
  chaseCommit: {
    toX: number;
    toY: number;
    chasers: Array<{ id: number; team: TeamId; eta: number }>;
  };

  // ── Aerial events (`.claude/rules/game-engine/aerial.md`) ─────────────────
  /** A cross was played toward (`toX`, `toY`) — the landing point after the error model. */
  crossStarted:    { player: number; toX: number; toY: number; intendedRunnerId: number | null };
  /** A long ball was played over the line toward `targetId`. */
  longBallStarted: { player: number; toX: number; toY: number; targetId: number | null; lofted?: boolean };
  /**
   * A high ball (cross / long ball) was resolved. `completed` = the passer's team won the first
   * contact (header, knock-down, control, or the loose ball it later picked up).
   */
  aerialResolved: {
    kind:      'cross' | 'long_ball';
    fromId:    number;
    winnerId:  number | null;
    completed: boolean;
    outcome:   'header' | 'knockdown' | 'control' | 'clearance' | 'claim' | 'punch' | 'blocked' | 'loose' | 'offside' | 'foul';
  };
  /** Two players contested a high ball in the air (best contestant of each team). */
  aerialDuel: { winnerId: number; loserId: number; x: number; y: number; probWinner: number; kind: 'cross' | 'long_ball' | 'clearance' };
  /**
   * Stage 10 (`aerial.md` → "Stage 10"): the first contact with a high ball along its flight, at height `z` (yd),
   * `air` above FM's 1.2 m; `toucherId` null when nobody met it before it landed. `contestants`: who went for it (the
   * best of each team, or the toucher alone) and who won — the header counts by position.
   */
  aerialContact: {
    kind: 'cross' | 'long_ball' | 'clearance';
    corner: boolean;
    passerTeam: TeamId;
    toucherId: number | null;
    toucherTeam: TeamId | null;
    keeper: boolean;
    x: number; y: number; z: number;
    air: boolean;
    contested: boolean;
    flightS: number;
    /** Stage 11: the contact (or the landing) is inside the defending team's penalty area. */
    inBox?: boolean;
    contestants: Array<{ id: number; team: TeamId; line: 'GK' | 'DEF' | 'MID' | 'FWD'; won: boolean }>;
  };
  /** A goalkeeper came for a high ball: `claimed` (caught) or punched. */
  /** `x`/`y`: where the ball drops (the drawing has the keeper reach it). */
  gkClaim: { keeperId: number; claimed: boolean; chance: number; x?: number; y?: number };
  /**
   * The keeper leaves his position for the ball (`Keeper.ts`): `high` = he comes for a high ball (stage 11: only when he
   * gets there first, within his claim depth), `loose` = a loose ball in his box he gets to first; `sweep` / `rush` only
   * with `FM_KEEPER` off (the 7.7 sweeper and 1-v-1 rush). `depth` = yards off his line of the point.
   */
  keeperComeOut: { keeperId: number; kind: 'high' | 'loose' | 'sweep' | 'rush'; depth: number };
  /** The keeper won a loose ball (`inBox`: inside his penalty area). */
  keeperCollect: { keeperId: number; inBox: boolean };
  /** A keeper's challenge at a holder's feet (the holder ran into him): `won` the ball or not. */
  keeperFeet: { keeperId: number; won: boolean };
  /**
   * Movement of one step (`kinematics.md`): yards covered per player, and the players whose run just became a sprint
   * (≥ SPRINT_FRACTION of their top speed for SPRINT_SECONDS).
   */
  playerMoved: { moves: Array<[number, number]>; sprints: number[] };
  /** What a save did (12.10): held, spilled loose in front of goal, or parried behind for a corner. */
  keeperSave: { keeperId: number; kind: "hold" | "spill" | "parry"; grade?: "routine" | "good" | "difficult"; x?: number; y?: number; z?: number };
  /** A rehearsed routine was called for a corner / crossed free kick (`set-pieces-play.md`). */
  setPieceRoutine: { team: 'A' | 'B'; takerId: number; kind: 'corner' | 'free_kick'; target: string; attackers: number };
  /** A header at goal (also emitted as a `shot`). */
  header: { player: number; xg: number };

  // ── Shot event ───────────────────────────────────────────────────────────
  /** Stage 20 (4c-3): a side won the ball (open play); `sinceLost` = game seconds since it last lost it. */
  possessionWon: { team: import('@/GameEngine/types').TeamId; sinceLost: number };
  /** Stage 17 (ratings): `passerId` = the teammate whose pass led to it (a chance created), `setPiece` when it came
   *  from a set piece (no open-play xA), `penalty` for an in-match penalty (no npxG). Emitted the moment a player
   *  takes a shot. */
  shot: { player: number; xg: number; passerId?: number; setPiece?: true; penalty?: true };
  /** Stage 4 (`movement.md`): an open-play shot blocked on its line (also counted as a shot). */
  shotBlocked: { player: number; blockerId: number };
  /** Stage 17 (`player-scores.md` → "Momentum"): FM's momentum points a side earned (presentation and statistics only). */
  momentumPoints: { team: TeamId; kind: import('@/GameEngine/Configs/MomentumConfig').MomentumEvent; points: number; minute: number };

  // ── Defensive events ─────────────────────────────────────────────────────
  /** Emitted on every tackle attempt (success or failure). */
  tackle: { player: number; targetId: number; success: boolean; chance: number };
  /** Emitted on every interception attempt (success or failure). */
  interception: { player: number; success: boolean; chance: number };
  /**
   * Stage 5 (`interception.md`): a defender touched a physical pass on its way (no dice for the touch to happen): what
   * the touch did, the ball's speed (m/s) and height (m), how far from his body (0 feet .. 1 edge of reach) and the
   * chance he had to control it.
   */
  interceptionTouch: {
    player: number; team: TeamId; passerId: number; kind: 'regular' | 'through';
    outcome: 'control' | 'clear' | 'deflect' | 'miss'; speedMs: number; zM: number; offset: number; control: number; flight: number;
  };
  /** Emitted on every dribble attempt (success = attacker beats defender). */
  dribble: { player: number; targetId: number; success: boolean; chance: number };

  // ── Rating events ─────────────────────────────────────────────────────────
  /** Emitted after any rating change. Payload is a full snapshot of all ratings. */
  ratingsUpdated: Record<number, number>;

  // ── Statistics events ─────────────────────────────────────────────────────
  /** Emitted after any stat change. Payload is a full snapshot of all player stats. */
  statsUpdated: Record<number, import('@/GameEngine/Domain/Statistics').PlayerStats>;

  // ── Discipline events (`.claude/rules/game-engine/fouls.md`) ─────────────
  /** A resolved tackle / loose-ball duel was a foul. `team` is the offender's team; `x`/`y` the foul spot. */
  foul: {
    offenderId: number;
    fouledId:   number;
    team:       TeamId;
    kind:       import('@/GameEngine/Domain/Fouls').FoulKind;
    x:          number;
    y:          number;
    /** Inside the offender's penalty area — the restart is a penalty. */
    inBox:      boolean;
    minute:     number;
    /** Third of the foul from the fouled team's view (0 own, 1 middle, 2 final; stage 13). */
    third?:     0 | 1 | 2;
    /** What the fouled player was doing (stage 13). */
    context?:   import('@/GameEngine/Domain/Fouls').FoulContextKind;
  };
  /** Stage 13 (`OffsideRuns.ts`): an attacker starts a spell of reading the offside line wrongly (past it) or a lapse. */
  lineMisread: { playerId: number; team: TeamId; err: number; lapse: boolean };
  /** Stage 16 (`DefensiveMind.ts`): a new mind window is a concentration lapse (defending or off the ball). */
  mindLapse: { playerId: number; team: TeamId; kind: 'defence' | 'offball' };
  /** Phase 5 (`Confidence.ts`): a player's in-match confidence moved (`value` after, `delta` applied after the cap). */
  confidence: { playerId: number; team: TeamId; delta: number; value: number; reason: import('@/GameEngine/Domain/Confidence').ConfidenceReason };
  /** Stage 16: the mind changed a defender's intent (lapse = dropped his mark / held back; else noise or aggression). */
  mindDefenseShift: { playerId: number; team: TeamId; from: string; to: string; lapse: boolean };
  /** Stage 13: a contact foul on (or, rarely, by) the ball holder, without a tackle. Emitted after `foul`. */
  contactFoul: { offenderId: number; fouledId: number; team: TeamId; context: import('@/GameEngine/Domain/Fouls').FoulContextKind };
  /** A card was shown. A second yellow emits the yellow and then a red with `secondYellow: true`. */
  card: { playerId: number; playerName: string; team: TeamId; card: 'yellow' | 'red'; secondYellow: boolean; minute: number };
  /** A free kick was awarded to `team` (the fouled side). `dangerous` = taken with the freeKick_* layouts. */
  freeKickAwarded: { team: TeamId; takerId: number; x: number; y: number; dangerous: boolean; minute: number };
  /**
   * A corner was awarded to `team` (`set-pieces-play.md`). `source` is what put the ball behind:
   * a keeper's save, a deflected shot, a blocked / headed-clear cross, a tackle, a loose ball.
   */
  cornerAwarded: { team: TeamId; takerId: number; source: CornerSource };
  throwInAwarded: { team: TeamId; takerId: number };
  /**
   * Stage 12 (`set-pieces-play.md` → "Stage 12"): a set piece is taken — how (`delivery`), how far (yd), a throw-in
   * backward, and at a corner the players of each side in the box at the kick (keepers included).
   */
  setPieceTaken: {
    team: TeamId; takerId: number; kind: 'corner' | 'free_kick' | 'throw_in' | 'goal_kick'; delivery: import('@/GameEngine/types').SetPieceDelivery;
    distance: number; backward?: boolean; attInBox?: number; defInBox?: number;
  };
  /** A direct free kick at goal: `xg` after the wall, `wallSize` men, `blocked` = it struck the wall. */
  directFreeKick: { player: number; xg: number; wallSize: number; blocked: boolean };
  /** Delivery chosen by a corner / crossed free-kick taker (/test set-piece overlay; debug only). */
  setPieceScores: {
    playerId: number;
    playerName: string;
    kind: 'corner' | 'free_kick';
    chosen: import('@/GameEngine/Domain/Aerial').CrossTargetKind | 'short';
    options: Array<{ kind: import('@/GameEngine/Domain/Aerial').CrossTargetKind | 'short'; x: number; y: number; raw: number; attackers: number; defenders: number }>;
  };
  /** A penalty was awarded to `team` (the fouled side). */
  penaltyAwarded: { team: TeamId; takerId: number; offenderId: number; minute: number };
  /** An in-match penalty was taken (shootout kicks use `penaltyKick` instead). */
  penaltyResolved: { team: TeamId; takerId: number; keeperId: number | null; scored: boolean; chance: number; saved?: boolean; decisive?: boolean };

  // ── Offside event ─────────────────────────────────────────────────────────
  /** Emitted when a pass completion is cancelled due to the receiver being offside. */
  offsideCalled: { team: TeamId; receiverId: number; lineX?: number };

  // ── Referee errors and VAR (`.claude/rules/game/var.md`) ──────────────────
  /** The referee got a call wrong; `team` = the side the mistake hurt. `corrected` = the VAR fixes it now. */
  refereeError: { kind: import('@/GameEngine/Domain/Var').RefereeErrorKind; team: TeamId; playerId: number; corrected: boolean; minute: number };
  /** A VAR check starts (play stops for `VAR_CONFIG.REVIEW_SECONDS`). */
  varCheck: { kind: import('@/GameEngine/Domain/Var').VarReviewKind; minute: number };
  /**
   * A VAR check ends. `against` = the side the final decision goes against (overturned: the side the original call
   * favoured). `playerId` = the player at the centre of the call (taker, offender, scorer).
   */
  varReview: { kind: import('@/GameEngine/Domain/Var').VarReviewKind; outcome: 'confirmed' | 'overturned'; against: TeamId; playerId: number; offenderId?: number; minute: number };
  /** A goal ruled out by the VAR: score, stats and ratings of the goal are undone. */
  /** The human manager's complaint earned a card (live match only): the pitch of whoever watches draws it. */
  managerCard: { team: TeamId; card: "yellow" | "red"; minute: number };
  /** A complaint without a card in a match between two managers (9.6.5): `bias` = the referee took it badly. */
  managerComplaint: { team: TeamId; result: "calm" | "bias" };
  goalDisallowed: { team: TeamId; scorerId: number; assistId?: number; header?: boolean; setPiece?: SetPieceGoalKind; score: { A: number; B: number }; minute: number };

  // ── Decision telemetry (`.claude/rules/game-engine/decisions.md`) ─────────
  /**
   * One fresh decision of the ball holder / an off-ball attacker / a defender, with its score vector. Emitted only
   * while somebody listens (`gameBus.has`): `Statistics.ts`, the baseline script, `/test`. Set-piece takers and the
   * unscored early returns (tackle range, recovery, keeper) emit nothing.
   */
  holderDecision:    DecisionTelemetryEvent;
  /** One of the holder's extra moves (`HolderMoves.ts`): started, and for shield / chip / round the outcome. */
  /** `counted`: a physical chip's goal (stage 7) — its attempt was already counted at the strike. */
  holderMove: { playerId: number; team: TeamId; move: 'shield' | 'cut_inside' | 'lay_off' | 'chip' | 'round_keeper'; phase: 'start' | 'success' | 'fail'; counted?: true };
  holderMind:        HolderMindEvent;
  /** Stage 4 (`movement.md`): the ball ran loose off a body or a bad touch (`playerId` = who touched it last). */
  ballRunsLoose: { playerId: number; team: TeamId; cause: LooseBallCause; x: number; y: number; vx: number; vy: number };
  /** Stage 4: a loose ball rolled out of play (throw-in / goal kick / corner follows). */
  /** Stage 3 (`ball-3d.md`): a flight of the 3D ball ended (a pass, a shot, a loose spell). Peak in yards, air time in
   *  seconds above `AIR_Z`, distance of the launch in yards, height where it ended (first contact / landing). */
  ballFlight: { team: TeamId | null; kind: import('@/GameEngine/types').BallFlightKind; peak: number; air: number; distance: number; bounces: number; endZ: number };
  /** Stage 4 (`pass-physics.md`): a physical pass left the passer. Speed and vz in yd/s, distance in yd; (aimX, aimY)
   *  where it was meant to go, (toX, toY) where the physics takes it; T its expected flight (s). */
  passLaunched: { player: number; team: TeamId; type: import('@/GameEngine/types').PassType; distance: number; speed: number; vz: number; aimX: number; aimY: number; toX: number; toY: number; T: number };
  ballOutOfPlay: { team: TeamId; cause: LooseBallCause | 'through' | 'other'; kind: 'throw_in' | 'goal_kick' | 'corner' };
  /** Stage 4: the back line changed state (`team` = the defending side). */
  backLineState: { team: TeamId; mode: BackLineMode; x: number };
  /** Stage 4: a second defender stands off a pressed holder instead of closing in too. */
  pressStandOff: { playerId: number; team: TeamId; holderId: number };
  /** Stage 4: a teammate comes short to offer a pressed holder a safe option. */
  supportShort: { playerId: number; team: TeamId; holderId: number };
  /** Stage 4: an anticipating player read the play early (press start or a loose-ball chase). */
  anticipationRead: { playerId: number; team: TeamId; kind: 'press' | 'chase' | 'intercept'; lookahead: number };
  offBallDecision:   DecisionTelemetryEvent;
  defensiveDecision: DecisionTelemetryEvent;

  // ── Debug events ──────────────────────────────────────────────────────────
  /** Emitted every tick for the ball holder when debug mode is on. */
  decisionScores: {
    playerName: string;
    playerId: number;
    shoot: number;
    pass: number;
    carry: number;
    dribble: number;
    throughBall: number;
    cross: number;
    longBall: number;
    best: 'shoot' | 'pass' | 'carry' | 'dribble' | 'through_ball' | 'cross' | 'long_ball';
    /** Component breakdown for each action's chosen target (best lane / best receiver). */
    breakdowns: {
      shoot: {
        dist:        number;
        openAngle:   number;
        pressure:    number;
        xg:          number;
        threshold:   number;
        roleScore:   number;
        xgFloor:     number;
        intentBonus: number;
        score:       number;
        /** Stage 6 (`xg.md`): the FM xG model of the shot (with `FM_XG`). */
        fm?: { model: string; features: Record<string, number>; availableM: number; coveredM: number; inTriangle: number };
        /** Stage 9: the FM shot gate (factor null = beyond 30 m) and the clean xG the value reads. */
        gate?: { factor: number | null; cleanXg: number; distM: number };
      };
      pass: {
        toId:               number | null;
        laneScore:          number;
        progressScore:      number;
        receiverSpaceScore: number;
        distancePenalty:    number;
        goalProximityBonus: number;
        visionRangePenalty: number;
        passTargetBonus:    number;
        receiverRoleBonus:  number;
        quality:            number;
        roleBias:           number;
        baseScore:          number;
        playerModifier:     number;
        tacticalModifier:   number;
        rawScore:           number;
        score:              number;
      };
      carry: {
        dx:              number;
        dy:              number;
        clearanceScore:  number;
        progressScore:   number;
        angleScore:      number;
        crowdPenalty:    number;
        roleBias:        number;
        visionBonus:     number;
        pressurePenalty: number;
        baseScore:       number;
        playerModifier:  number;
        rolePenalty:     number;
        bylinePenalty:   number;
        laneBonus:       number;
        rawScore:        number;
        score:           number;
      } | null;
      dribble: {
        targetId:     number | null;
        roleTendency: number;
        forwardBlock: number;
        rawScore:     number;
        score:        number;
        loneFactor?:  number;
      };
    };
  };
  /** Emitted every tick for each defending player when debug mode is on. */
  defensiveScores: {
    playerId:     number;
    playerName:   string;
    chosenIntent: import('@/GameEngine/Domain/DefensivePositioning').DefensiveIntent;
    scores: {
      hold_shape:           number;
      track_mark:           number;
      press_holder:         number;
      step_into_carry_lane: number;
    };
    holderThreat:   number;
    markThreat:     number;
    carryLaneBonus: number;
    /** The slot's role variant (player instructions); absent = default. */
    variant?:       string;
    /** Engine id of the opponent this player man-marks; absent = zonal. */
    manMarkTargetId?: number;
  };
  /** Emitted every tick for each off-ball attacker when debug mode is on. */
  offBallScores: {
    playerId:         number;
    playerName:       string;
    bestScore:        number;
    currentPassScore: number;
    intent:           'offer_support' | 'hold_space' | 'make_run';
    intentScores: {
      offer_support: number;
      hold_space:    number;
      make_run:      number;
    };
    decision:         'support_run' | 'create_space' | 'idle';
    /** The slot's role variant (player instructions); absent = default. */
    variant?:         string;
  };
  /**
   * Emitted every live tick while a team has man-marking pairs (`GameState.manMarks`): the marked
   * targets and the game-seconds elapsed. Feeds `Statistics.ts` (minutes marked, the target's
   * touches / shots / goals while marked).
   */
  manMarkTick: { targetIds: number[]; seconds: number };
  /**
   * Emitted every live tick with the ball in play (no set piece, VAR check or shot in flight): the
   * outfield players of the defending team (the side without the last touch) within 8 yards of the
   * ball (#145, `Domain/BallCluster.ts`). Feeds the ball-cluster statistics.
   */
  ballCluster: { defendingTeam: TeamId; defendersNear: number; attackersNear: number };
  /** Stage 15 (`team-shape.md`): a forward presses in the pass shadow of the holder (once per holder–presser pair). */
  shadowPress: { playerId: number; team: TeamId; holderId: number; receiverId: number };
  /** Stage 15: a holder of the shape covers a teammate's vacated zone (once per spell). */
  zoneCover: { playerId: number; team: TeamId; zoneOwnerId: number };
  /** Stage 15: the defending side's pressing state this tick (the predicted ball in FM's 3×3 grid), and the tick's seconds. */
  pressState: { team: TeamId; state: number; seconds: number };
  /** Stage 15: a runner goes on the last defender's shoulder (early = before any pass, a mistimed run). */
  shoulderRun: { playerId: number; team: TeamId; early: boolean };

  /**
   * Emitted every tick for the ball holder when debug mode is on — top-N
   * through-ball candidate cells with full score breakdowns. Drives the
   * /test screen heatmap overlay and the score-breakdown panel.
   */
  throughBallScores: {
    playerId:    number;
    playerName:  string;
    /** Highest cell score across all candidates. 0 when no candidate is viable. */
    bestScore:   number;
    /** Up to MAX_CANDIDATES cells, sorted by score descending. */
    cells: Array<{
      x:                  number;
      y:                  number;
      score:              number;
      raceMargin:         number;
      bestAttackerId:     number | null;
      bestAttackerEta:    number;
      bestDefenderId:     number | null;
      bestDefenderEta:    number;
      raceMarginScore:    number;
      spaceQualityScore:  number;
      goalThreatScore:    number;
      passerSkillScore:   number;
      pathClearScore:     number;
      laneRiskPenalty:    number;
      offsideRiskPenalty: number;
    }>;
  };

  /**
   * Emitted every tick for the ball holder when debug mode is on and he is in a crossing
   * position — the three cross targets with their score breakdown (/test aerial overlay).
   */
  crossScores: {
    playerId:   number;
    playerName: string;
    targets: Array<{
      kind:      import('@/GameEngine/Domain/Aerial').CrossTargetKind;
      x:         number;
      y:         number;
      attackers: number;
      defenders: number;
      heading:   number;
      gkClaim:   boolean;
      raw:       number;
      score:     number;
      /** Stage 10: FM's share of crosses aimed at this zone (the target is drawn by it). */
      weight?:   number;
    }>;
  };

  // ── Test / debug commands ────────────────────────────────────────────────
  /** Emitted by the TestScreen to directly mutate engine state for debugging. */
  testCommand:
    | { type: 'movePlayer';    id: number; x: number; y: number }
    | { type: 'giveBall';      id: number }
    | { type: 'patchPlayers';  players: import('@/GameEngine/types').GamePlayer[] }
    /** A live match edit from the match screen (tactics, positions, instructions): applied to the pitch's own state, never to a stale React copy. */
    | { type: 'edit'; edit: (s: import('@/GameEngine/types').GameState) => import('@/GameEngine/types').GameState }
    | { type: 'triggerPhase';  phase: 'halfTime' | 'matchEnd' | 'endPeriod' }
    | { type: 'setTeamIntent'; team: import('@/GameEngine/types').TeamId; intent: import('@/GameEngine/types').TeamIntent }
    /** Player instructions (`/test`): one slot's role variant / pressing, live. */
    | { type: 'setInstruction'; team: import('@/GameEngine/types').TeamId; slot: number; instruction: import('@/types/tacticsTypes').SlotInstruction | null }
    /** Substitution panel (`/test`): change the team's formation live (ready-made id). */
    | { type: 'changeFormation'; team: import('@/GameEngine/types').TeamId; formation: string }
    /** Man-marking (`/test`): the team's slots mark the opponent slots (replaces the pairs). */
    | { type: 'setManMarks'; team: import('@/GameEngine/types').TeamId; marks: { slot: number; targetSlot: number }[] }
    /** Substitution panel (`/test`): queue a substitution (engine ids, flushed at the next stoppage). */
    | { type: 'queueSub'; team: import('@/GameEngine/types').TeamId; outId: number; inId: number }
    /** Substitution panel (`/test`): two starters swap slots (`swapPlayerPositions`, no substitution used). */
    | { type: 'swapPositions'; team: import('@/GameEngine/types').TeamId; aId: number; bId: number }
    /** `/test`: shows an outfield player of `team` a straight red card. */
    | { type: 'sendOff'; team: import('@/GameEngine/types').TeamId }
    /** Substitution panel (`/test`): a starter moves to an empty slot (`moveToEmptySlot`). */
    | { type: 'moveToSlot'; team: import('@/GameEngine/types').TeamId; id: number; slot: number }
    /** Manual injury substitutions (`/test`, #140): the team picks the replacement of an injured player. */
    | { type: 'setManualInjurySubs'; team: import('@/GameEngine/types').TeamId; on: boolean }
    /** /test: 2D penalties for these teams (empty = automatic), and the answer to the pending one. */
    | { type: 'setPenaltyInteractive'; teams: import('@/GameEngine/types').TeamId[] }
    | { type: 'penaltyOutcome'; outcome: import('@/GameEngine/types').PenaltyOutcome }
    /** Substitution panel (`/test`, #140): a bench player fills an injury vacancy (`fillInjuryVacancy`). */
    | { type: 'fillVacancy'; team: import('@/GameEngine/types').TeamId; injuredId: number; inId: number }
    /**
     * Referee / VAR fields of the running match (`var.md`): a complaint's bias, the assistant's subs (manager sent
     * off), `/test`'s forced error and referee. Merged into the pitch's state as given.
     */
    /** /test: fire the stadium's flares and fireworks now (a big game's kickoff burst). */
    | { type: 'celebrate' }
    | { type: 'varPatch'; patch: Partial<Pick<import('@/GameEngine/types').GameState, 'refereeBias' | 'autoSubs' | 'forcedRefError' | 'referee'>> };

  /**
   * Emitted when team tactics change at runtime (TestScreen tactic buttons).
   * PixiPitch listens and re-runs decide() for the ball holder so the debug
   * panel reflects the new weights immediately, even while paused.
   */
  tacticsChanged: { team: import('@/GameEngine/types').TeamId };

  /**
   * Emitted whenever a possession transfer changes the per-team intent.
   * Carries the full `{ A, B }` map so debug surfaces don't need to track
   * previous values. Fires zero or one times per possession transfer.
   */
  teamIntentChanged: { teamIntent: { A: import('@/GameEngine/types').TeamIntent; B: import('@/GameEngine/types').TeamIntent } };

  // ── Substitution event ────────────────────────────────────────────────────
  /**
   * Emitted when a substitution is executed so Statistics and PlayerRating
   * can register the incoming player under their own engine id.
   *
   * `outEnergy` is the outgoing player's energy (0–100) at the moment of the swap — Statistics
   * uses it to fold subbed-off players into the team's average end-of-match energy (see
   * `.claude/rules/game/fitness.md`). `reason` is `'fatigue'` only when the substitution came
   * from `evaluateAiSubstitutions` (AiSubstitution.ts); absent for a manual/tactical substitution
   * (e.g. the user's own sub in MatchScreen) — Statistics counts only the former as a fatigue sub.
   */
  /**
   * Stage 14 (`fitness.md` → "FM condition"): once per match minute of live play per team, the outfield median
   * condition and the keeper's (null without one). `Statistics.ts` keeps it by minute for `/lab`.
   */
  conditionSample: { minute: number; team: TeamId; median: number; keeper: number | null };
  playerSubstituted: { outId: number; inId: number; team: TeamId; outEnergy: number; reason?: import('@/GameEngine/types').SubstitutionReason; minute?: number };

  /** Two starters of `team` swapped slots mid-match (`swapPlayerPositions`, #115) — no substitution used. */
  positionsSwapped: { team: TeamId; aId: number; bId: number };

  /**
   * Emitted when a player suffers an in-match injury — either the per-minute risk roll or a
   * contact event (tackle / loose-ball duel). See `docs/superpowers/specs/2026-09-28-injuries-design.md`
   * §1 "Na partida" and `Domain/injury/injury.ts`.
   */
  injury: { playerId: number; playerName: string; team: TeamId; minute: number; severity: import('@/Domain/injury/injury').InjurySeverity };
  /** The referee stopped play for an injury; `team` restarts at (x, y) with `takerId` (`stopForInjury`, 12.1). */
  injuryStoppage: { team: TeamId; takerId: number; x: number; y: number; minute: number };
  /** An injured player of a `manualInjurySubs` team left the pitch with no replacement: the manager picks one (#140). */
  injuryNeedsSub: { team: TeamId; injuredId: number; injuredName: string; slotIndex: number; suggestedInId: number | null };

  // ── Match flow events ─────────────────────────────────────────────────────
  /**
   * Emitted when play restarts from the centre: opening kickoff, second half, or after a goal.
   */
  kickOff: { team: TeamId; phase: 'firstHalf' | 'secondHalf' | 'extraTimeFirst' | 'extraTimeSecond' | 'afterGoal' };
  /** Emitted once when the match clock starts (preMatch countdown ends). */
  matchStart: { extraTime: number };
  /** At kickoff, by a side that came with a game plan against a studied manager (`.claude/rules/game/study.md`). */
  studyPlan: { team: TeamId; level: 'medium' | 'high'; style: string };
  /** Emitted when the first half clock expires. Engine will auto-switch sides. */
  halfTime: { score: { A: number; B: number }; extraTime: number };
  /**
   * Emitted when the second half clock expires. Simulation freezes.
   *
   * `finalEnergy` is every player still on the pitch at full time (0–100 energy) — combined with
   * the `outEnergy` on each `playerSubstituted` event, Statistics can average "everyone who
   * appeared, at their exit energy" without needing direct access to `GameState` (see
   * `.claude/rules/game/fitness.md`).
   */
  matchEnd: {
    score: { A: number; B: number };
    decider?: import('@/GameEngine/types').KnockoutDecider | null;
    finalEnergy: Array<{ id: number; team: TeamId; energy: number }>;
  };
  /** Knockout match level after 90': extra time begins after a short break. */
  extraTimeStart: { score: { A: number; B: number } };
  /** One presented kick of a penalty shootout; `score` includes this kick. */
  penaltyKick: { team: TeamId; takerId: number; keeperId: number | null; scored: boolean; chance: number; score: { A: number; B: number }; result?: "goal" | "saved" | "miss" | "post" };
  /** A penalty waits for its 2D answer (`GameState.pendingPenalty`). */
  penaltyPending: { kind: "shootout" | "match"; team: TeamId; takerId: number; keeperId: number | null };
  /** Emitted once, right before `matchEnd`, when a shootout decided the match. */
  shootoutEnd: { winner: TeamId; score: { A: number; B: number } };

  /**
   * Full engine snapshot from React (MatchScreen) so PixiPitch can keep its internal
   * stateRef in sync with UI-driven updates (pending subs, formation changes) that
   * never go through tickState alone.
   */
  matchStateSync: GameState;
}

type Listener<T> = (payload: T) => void;
type Unsubscribe = () => void;

class TypedEventBus {
  private listeners = new Map<string, Set<Listener<unknown>>>();

  on<K extends keyof GameEvents>(event: K, fn: Listener<GameEvents[K]>): Unsubscribe {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event)!.add(fn as Listener<unknown>);
    return () => this.listeners.get(event)?.delete(fn as Listener<unknown>);
  }

  /** True when at least one listener is subscribed (lets emitters skip building a payload nobody reads). */
  has<K extends keyof GameEvents>(event: K): boolean {
    const set = this.listeners.get(event);
    return set !== undefined && set.size > 0;
  }

  emit<K extends keyof GameEvents>(event: K, payload: GameEvents[K]): void {
    this.listeners.get(event)?.forEach(fn => fn(payload));
  }
}

/**
 * Singleton bus shared across the entire app.
 * No React, no Pixi — any layer can import and use this.
 */
export const gameBus = new TypedEventBus();
