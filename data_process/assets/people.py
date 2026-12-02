"""Top-down figures (player, keeper, referee, assistant, coach, photographer) and the front-view crowd atlas."""
from __future__ import annotations

import math

import numpy as np

from common import (OUT, SKIN, Canvas, Layers, hex_rgb, save_atlas)

TD = 64  # top-down frame side
TD_LAYERS = ["socks", "shirt", "trim", "skin", "hair", "detail"]
BOOT = np.array((30, 34, 44), np.float32)
GLOVE = np.array((236, 240, 244), np.float32)
CUFF = np.array((46, 56, 74), np.float32)


def _rot(p, deg, origin):
    c, s = math.cos(math.radians(deg)), math.sin(math.radians(deg))
    x, y = p[0] - origin[0], p[1] - origin[1]
    return (origin[0] + x * c - y * s, origin[1] + x * s + y * c)


def _shaded(cv, color, cx, cy, rx, ry, angle=0.0, lo=0.62):
    return np.asarray(color, np.float32) * cv.dome(cx, cy, rx, ry, angle, lo=lo)[..., None]


RUN_FRAMES = 8
STRIDE = 15.5


def running_spec(phi: float | None, amp: float = 1.0, lift: float = 1.0) -> dict:
    """phi: run phase in radians, None = standing. sin(phi) = +1: right arm and left foot fully forward. Every part
    follows the same phase, so the 8 frames read as one continuous motion. amp scales stride and arm swing (a walk is
    ~0.45); lift scales how far the swinging foot rises and the body bounces (a walk has neither flight nor bounce)."""
    if phi is None:
        return {"s": 0.0, "legs": [((28.5, 37.0), (28.6, 28.5), 0.0), ((35.5, 37.0), (35.4, 28.5), 0.0)], "head_dy": 0.0}
    s, c = math.sin(phi), math.cos(phi)
    # The foot travelling forward is the one in the air: it comes up toward the camera (drawn a little bigger).
    left = ((28.5, 37.0), (27.4, 35.0 - STRIDE * amp * s), max(0.0, c) * lift)
    right = ((35.5, 37.0), (36.6, 35.0 + STRIDE * amp * s), max(0.0, -c) * lift)
    # Flight phase (feet passing) is the top of the bounce: the body comes slightly closer to the camera.
    return {"s": s * amp, "legs": [left, right], "head_dy": -1.0 * amp, "bounce": abs(c) * lift}


def sidestep_spec(phi: float) -> dict:
    """Chasse step for an assistant referee shuffling along the touchline while facing the pitch: the feet spread
    apart and come back together (the trailing foot chases the leading one), arms held a little out, a small hop."""
    c = math.cos(phi)
    spread = 0.5 + 0.5 * c                       # 1 = feet apart, 0 = together
    dx = 8.5 + 10.0 * spread                   # past the shoulders when apart, so it reads from above
    hop = max(0.0, -c) * 0.6                     # airborne as the feet come together
    legs = [((28.5, 37.0), (32.0 - dx, 34.0), hop), ((35.5, 37.0), (32.0 + dx, 34.0), hop)]
    return {"s": 0.0, "rot": 0.0, "legs": legs, "head_dy": -0.4, "bounce": hop,
            "arms": [((19.4, 34.4), (15.5 - 1.5 * spread, 37.0)), ((44.6, 34.4), (48.5 + 1.5 * spread, 37.0))],
            "boot_follow": False}


def _hand(sh, side, swing):
    """Where the hand is for an arm swing in -1..1: forward it also comes in toward the body (bent elbow)."""
    return (sh[0] + side * (2.4 - 1.6 * max(0.0, swing)), sh[1] + 1.5 - 10.0 * swing)


def topdown(spec: dict) -> Layers:
    """Paints one top-down figure facing up (-y). Every geometric choice can be overridden in spec."""
    cv = Canvas(TD, TD)
    L = Layers(cv, TD_LAYERS)
    cx, cy = spec.get("center", (32.0, 35.0))
    s = spec.get("s", 0.0)
    rot = spec.get("rot", -8.0 * s)
    trx, try_ = spec.get("torso", (15.5, 8.2))
    grow = 1.0 + 0.035 * spec.get("bounce", 0.0)
    trx, try_ = trx * grow, try_ * grow
    long_sleeves = spec.get("long_sleeves", False)
    hand_color = spec.get("hand")  # None = skin, else baked RGB (gloves)

    # Legs (socks layer) and boots (baked).
    limb = spec.get("limb", 1.0)
    arm = spec.get("arm", limb)  # arm thickness on its own, so a slim body keeps full arms

    def draw_leg(leg):
        hip, foot = leg[0], leg[1]
        k = 1.0 + 0.2 * (leg[2] if len(leg) > 2 else 0.0)  # a lifted foot is nearer the camera
        ang = math.degrees(math.atan2(foot[0] - hip[0], -(foot[1] - hip[1]))) if spec.get("boot_follow") else 0.0
        L.part("socks", lambda g, h=hip, f=foot, k=k: cv.capsule(h, f, 2.6 * limb, g, 2.2 * k * limb), 0.9, stroke=0.9)
        L.part("detail", lambda g, f=foot, a=ang, k=k: cv.ellipse(f[0], f[1] - 1.6, 2.5 * k, 4.3 * k, a, g),
               _shaded(cv, BOOT, foot[0], foot[1] - 1.6, 2.5 * k, 4.3 * k, ang, lo=0.7) * 1.25, stroke=0.7)

    for leg in spec.get("legs", []):
        draw_leg(leg)

    for prop in spec.get("props_under", []):
        prop(cv, L)

    # Jacket tails (coach) under the torso.
    if spec.get("tails"):
        tx, ty, rx, ry = spec["tails"]
        L.part("shirt", lambda g: cv.ellipse(tx, ty, rx, ry, rot, g), cv.dome(tx, ty, rx, ry, rot, lo=0.55, hi=0.86),
               stroke=1.0)

    # Arms: forearm + hand, then the sleeve over the elbow.
    arms = spec.get("arms")
    if arms is None:
        arms = []
        for side in (-1, 1):
            sh = _rot((cx + side * (trx - 2.9), cy - 0.6), rot, (cx, cy))
            swing = s * side
            hand = _hand(sh, side, swing)
            arms.append((sh, hand))
    for sh, hand in arms:
        elbow = (sh[0] + (hand[0] - sh[0]) * 0.5, sh[1] + (hand[1] - sh[1]) * 0.5)
        fore_layer, fore_col = ("shirt", 0.86) if long_sleeves else ("skin", 0.92)
        L.part(fore_layer, lambda g, a=elbow, b=hand: cv.capsule(a, b, 2.7 * arm, g, 2.4 * arm), fore_col, stroke=0.9)
        if hand_color is None:
            L.part("skin", lambda g, h=hand: cv.circle(h[0], h[1], 2.9 * arm, g), cv.dome(hand[0], hand[1], 2.9, 2.9), stroke=0.9)
        else:
            L.part("detail", lambda g, h=hand: cv.circle(h[0], h[1], 3.4, g),
                   _shaded(cv, hand_color, hand[0], hand[1], 3.4, 3.4, lo=0.7), stroke=0.9)
            L.paint("detail", cv.capsule(elbow, (hand[0] * 0.75 + elbow[0] * 0.25, hand[1] * 0.75 + elbow[1] * 0.25),
                                         2.9) * (1 - cv.circle(hand[0], hand[1], 3.4)), CUFF)
        L.part("shirt", lambda g, a=sh, b=elbow: cv.capsule(a, b, 4.3 * arm, g, 3.6 * arm),
               cv.dome(sh[0], sh[1], 5, 5, lo=0.7), stroke=1.0)
        # Sleeve cuff in the kit's second colour.
        cuff = cv.capsule(sh, elbow, 4.3 * arm, 0, 3.6 * arm) * cv.circle(elbow[0], elbow[1], 2.0 * arm)
        L.paint("trim", cuff, 0.92)

    for prop in spec.get("props_mid", []):
        prop(cv, L)

    # Torso (shoulders seen from above) with a slightly darker collar ring around the neck.
    L.part("shirt", lambda g: cv.ellipse(cx, cy, trx, try_, rot, g), cv.dome(cx, cy, trx, try_, rot, lo=0.68), stroke=1.0)
    if spec.get("yoke"):
        yoke = cv.ellipse(cx, cy - 1.0, trx - 0.2, try_ - 1.2, rot) * (cv.y < cy - 1.0 + 0 * cv.x)
        L.paint("shirt", yoke, cv.dome(cx, cy, trx, try_, rot, lo=0.35, hi=0.55))
    # A leg swung over the body (bicycle kick) is nearer the camera than the torso.
    for leg in spec.get("legs_over", []):
        draw_leg(leg)
    hx, hy = spec.get("head", (cx + 0.6 * s, cy - 3.6 + spec.get("head_dy", 0.0)))
    if spec.get("collar", True):
        L.paint("trim", cv.ellipse(hx, hy + 0.6, 8.9, 8.3), 0.9)

    for prop in spec.get("props_over", []):
        prop(cv, L)

    # Head: ears, skull, nose tip, then the hair (or cap) clipped to the skull.
    hr = spec.get("head_r", 7.4) * (1.0 + 0.03 * spec.get("bounce", 0.0))
    for side in (-1, 1):
        L.part("skin", lambda g, sd=side: cv.circle(hx + sd * (hr - 0.4), hy + 0.6, 1.9, g), 0.82, stroke=0.8)
    L.part("skin", lambda g: cv.circle(hx, hy, hr, g), cv.dome(hx, hy, hr, hr, lo=0.7), stroke=1.0)
    face_up = spec.get("face_up", False)
    if not face_up:
        L.part("skin", lambda g: cv.ellipse(hx, hy - hr - 0.1, 1.3, 1.1, 0, g), 0.9, stroke=0.7, stroke_alpha=0.6)
    skull = cv.circle(hx, hy, hr)
    if face_up:
        hair = cv.ellipse(hx, hy + hr * 0.68, hr + 0.1, hr * 0.6) * skull
        L.paint("hair", hair, cv.dome(hx, hy, hr, hr, lo=0.62))
        for side in (-1, 1):
            L.paint("detail", cv.circle(hx + side * 2.7, hy - 0.9, 0.95), (11, 18, 29), 0.6)
    elif spec.get("cap"):
        cap = cv.circle(hx, hy + 0.2, hr - 0.15) * skull
        L.paint("hair", cap, cv.dome(hx, hy, hr, hr, lo=0.62))
        L.paint("hair", cv.ellipse(hx, hy + hr + 1.6, 4.6, 2.6, 0) * (1 - skull), 0.55)  # brim worn backwards
        L.paint("detail", cv.circle(hx, hy + 0.5, 1.0), (40, 44, 54), 0.8)
    else:
        hair = cv.ellipse(hx, hy + 1.3, hr + 0.1, hr - 0.8) * skull
        ang = np.arctan2(cv.y - (hy + 3), cv.x - hx)
        rad = np.hypot(cv.x - hx, cv.y - (hy + 3))
        strands = 0.9 + 0.1 * np.sin(ang * 16 + rad * 0.9)
        edge = cv.ellipse(hx, hy + 1.3, hr + 0.75, hr - 0.15) * skull * (1 - hair)
        L.paint("detail", edge, (11, 18, 29), 0.35)
        L.paint("hair", hair, cv.dome(hx, hy, hr, hr, lo=0.62) * strands)
        # A soft sheen so dark hair still reads as a head from far away.
        L.paint("detail", hair * cv.ellipse(hx - hr * 0.3, hy + 0.2, hr * 0.42, hr * 0.26, -35), (255, 255, 255), 0.3)

    for prop in spec.get("props_top", []):
        prop(cv, L)
    return L


def layered_frames(prefix: str, specs: list[tuple[str, dict]], mirror: dict[str, str] | None = None):
    """Every pose → one frame per layer (`<prefix>-<pose>-<layer>`) plus a flat preview."""
    frames, flats = [], []
    for pose, spec in specs:
        L = topdown(spec)
        for name in TD_LAYERS:
            frames.append((f"{prefix}-{pose}-{name}", L.image(name)))
        flats.append((pose, L))
    return frames, flats


# --- poses --------------------------------------------------------------------------------------------------------
def run_cycle(extra: dict | None = None) -> list[tuple[str, dict]]:
    """idle + RUN_FRAMES frames over one stride, starting at the left-foot contact."""
    extra = extra or {}
    out = [("idle", {**running_spec(None), **extra})]
    for k in range(RUN_FRAMES):
        phi = math.pi / 2 + 2 * math.pi * k / RUN_FRAMES
        out.append((f"run-{k + 1:02d}", {**running_spec(phi), **extra, "phi": phi}))
    return out


def walk_cycle(extra: dict | None = None) -> list[tuple[str, dict]]:
    """RUN_FRAMES walking frames: a short stride, small arm swing, no flight, no bounce."""
    extra = extra or {}
    return [(f"walk-{k + 1:02d}", {**running_spec(math.pi / 2 + 2 * math.pi * k / RUN_FRAMES, amp=0.62, lift=0.2), **extra})
            for k in range(RUN_FRAMES)]


def sidestep_cycle(extra: dict | None = None) -> list[tuple[str, dict]]:
    extra = extra or {}
    return [(f"side-{k + 1:02d}", {**sidestep_spec(2 * math.pi * k / RUN_FRAMES), **extra}) for k in range(RUN_FRAMES)]


SH_L, SH_R = (19.4, 34.4), (44.6, 34.4)

# Proportion variants: "chibi" is the default look (big head, round shoulders); "real" is slimmer and closer to life.
PROPORTIONS = {"chibi": {}, "real": {"head_r": 5.7, "torso": (13.4, 6.8), "limb": 0.76}}


def action_poses(extra: dict | None = None) -> list[tuple[str, dict]]:
    """Kick, sliding tackle, header and the airplane celebration, all facing up (-y)."""
    extra = extra or {}
    prop = {k: v for k, v in extra.items() if k in ("head_r", "torso", "limb")}
    trx = prop.get("torso", (15.5, 8.2))[0]
    shl, shr = (32 - (trx - 2.9), 34.4), (32 + (trx - 2.9), 34.4)
    kick = {"rot": 12.0, "head_dy": -1.5, "bounce": 0.3,
            "legs": [((28.5, 37.0), (27.5, 31.0), 0.0), ((35.5, 37.0), (37.5, 21.0), 1.0)],
            "arms": [(shl, (10.5, 28.0)), (shr, (51.5, 42.0))]}
    tackle = {"center": (32.0, 40.0), "rot": 8.0, "head": (31.0, 38.0),
              "legs": [((28.5, 41.0), (23.5, 34.0), 0.0), ((35.5, 41.0), (37.0, 23.0), 0.6)],
              "arms": [((shl[0], 39.6), (13.0, 55.0)), ((shr[0], 39.6), (55.0, 40.0))]}
    header = {"head": (32.0, 27.5), "bounce": 1.0, "head_dy": -3.0,
              "legs": [((28.5, 37.0), (29.5, 40.0), 0.0), ((35.5, 37.0), (34.5, 40.0), 0.0)],
              "arms": [(shl, (8.5, 30.0)), (shr, (55.5, 30.0))]}
    celebrate = {**running_spec(1.2), "bounce": 0.7,
                 "arms": [(shl, (3.0, 37.0)), (shr, (61.0, 37.0))]}
    # Kick in three beats: wind-up (kicking leg back), contact (kick), follow-through (leg high across the body).
    kick_wind = {"rot": -10.0, "legs": [((28.5, 37.0), (28.0, 30.0), 0.0), ((35.5, 37.0), (37.0, 47.5), 0.4)],
                 "arms": [(shl, (12.0, 34.0)), (shr, (52.0, 26.0))]}
    kick_follow = {"rot": 18.0, "head_dy": -1.0, "bounce": 0.4,
                   "legs": [((28.5, 37.0), (27.5, 32.0), 0.0), ((35.5, 37.0), (27.5, 21.0), 1.0)],
                   "arms": [(shl, (9.0, 24.0)), (shr, (54.0, 44.0))]}
    pass_ = {"rot": 6.0, "legs": [((28.5, 37.0), (27.5, 32.0), 0.0), ((35.5, 37.0), (44.0, 27.0), 0.5)],
             "arms": [(shl, (13.0, 30.0)), (shr, (51.0, 38.0))]}
    # Diving header: the body flat and stretched forward, legs trailing; then the landing on wide feet.
    header_dive = {"center": (32.0, 37.0), "torso": (trx * 0.62, 12.5), "head": (32.0, 19.0), "rot": 0.0, "bounce": 1.0,
                   "legs": [((29.0, 45.0), (27.0, 60.0), 0.3), ((35.0, 45.0), (37.0, 60.0), 0.3)],
                   "arms": [((24.0, 31.0), (16.0, 45.0)), ((40.0, 31.0), (48.0, 45.0))]}
    header_land = {"legs": [((28.5, 37.0), (23.0, 32.0), 0.0), ((35.5, 37.0), (41.0, 39.0), 0.0)],
                   "arms": [(shl, (9.0, 39.0)), (shr, (55.0, 37.0))]}
    # Standing block tackle (leg out to the side) and the end of a slide (lower, on the ground).
    tackle_stand = {"rot": -14.0, "legs": [((28.5, 37.0), (26.5, 33.0), 0.0), ((35.5, 37.0), (49.0, 31.0), 0.5)],
                    "arms": [(shl, (12.0, 40.0)), (shr, (48.0, 24.0))]}
    slide_end = {"center": (32.0, 41.0), "rot": 4.0, "head": (31.0, 42.0),
                 "legs": [((28.5, 42.0), (26.0, 31.0), 0.0), ((35.5, 42.0), (35.5, 24.0), 0.3)],
                 "arms": [((shl[0], 40.6), (10.0, 52.0)), ((shr[0], 40.6), (54.0, 50.0))]}
    # Fouls and injuries: falling, flat on the ground, appealing with both arms up, down holding the knee.
    foul_fall = {"rot": 25.0, "head": (26.0, 30.0), "bounce": 0.5,
                 "legs": [((28.5, 37.0), (34.0, 49.0), 0.3), ((35.5, 37.0), (45.0, 45.0), 0.6)],
                 "arms": [(shl, (6.0, 25.0)), (shr, (58.0, 21.0))]}
    down = {"center": (32.0, 30.0), "torso": (trx * 0.6, 13.0), "head": (32.0, 13.0), "rot": 0.0,
            "legs": [((29.0, 40.0), (26.0, 60.0), 0.0), ((35.0, 40.0), (39.0, 59.0), 0.0)],
            "arms": [((24.0, 24.0), (16.0, 39.0)), ((40.0, 24.0), (48.0, 39.0))]}
    injured = {"center": (31.0, 30.0), "torso": (trx * 0.6, 12.5), "head": (29.0, 13.0), "rot": -12.0,
               "legs": [((28.0, 40.0), (25.0, 59.0), 0.0), ((34.0, 40.0), (41.0, 46.0), 0.7)],
               "arms": [((23.5, 24.0), (37.0, 43.0)), ((38.5, 24.0), (43.0, 42.0))]}
    appeal = {"head_dy": -0.5, "legs": [((28.5, 37.0), (27.5, 31.0), 0.0), ((35.5, 37.0), (36.5, 31.0), 0.0)],
              "arms": [(shl, (8.0, 17.0)), (shr, (56.0, 17.0))]}
    fist = {"bounce": 0.5, "legs": [((28.5, 37.0), (27.5, 31.0), 0.0), ((35.5, 37.0), (36.5, 31.0), 0.0)],
            "arms": [(shl, (14.0, 40.0)), (shr, (50.0, 9.0))]}
    # First touch: the receiving foot slightly forward, cushioning the ball.
    receive = {"rot": 0.0, "legs": [((28.5, 37.0), (28.0, 32.0), 0.0), ((35.5, 37.0), (36.5, 29.0), 0.35)],
               "arms": [(shl, (shl[0] - 1.0, 31.5)), (shr, (shr[0] + 2.2, 37.5))]}
    # Throw-in: the ball held in both hands behind the head, feet together; then the release, arms forward.
    throw_in = {"head_dy": 0.5, "legs": [((28.5, 37.0), (27.5, 31.0), 0.0), ((35.5, 37.0), (36.5, 33.0), 0.0)],
                "arms": [(shl, (28.0, 40.5)), (shr, (36.0, 40.5))]}
    throw_go = {"head_dy": -1.0, "bounce": 0.3, "legs": [((28.5, 37.0), (27.5, 29.0), 0.0), ((35.5, 37.0), (36.5, 39.0), 0.0)],
                "arms": [(shl, (28.0, 19.0)), (shr, (36.0, 19.0))]}
    # Knee slide: kneeling, leaning back, arms flung wide.
    knee_slide = {"head_dy": 1.5, "rot": 0.0, "legs": [((28.5, 37.0), (26.5, 47.5), 0.0), ((35.5, 37.0), (37.5, 47.5), 0.0)],
                  "arms": [(shl, (6.0, 21.0)), (shr, (58.0, 21.0))]}
    poses = (("knee-slide", knee_slide), ("throw-in", throw_in), ("throw-go", throw_go), ("receive", receive), ("kick", kick), ("kick-wind", kick_wind), ("kick-follow", kick_follow), ("pass", pass_),
             ("tackle", tackle), ("slide-end", slide_end), ("tackle-stand", tackle_stand),
             ("header", header), ("header-dive", header_dive), ("header-land", header_land),
             ("foul-fall", foul_fall), ("down", down), ("injured", injured), ("appeal", appeal),
             ("celebrate", celebrate), ("fist", fist))
    return [(name, {**spec, **prop}) for name, spec in poses]


def _mirror_spec(spec: dict) -> dict:
    """The same pose done to the other side: every x flipped, left and right limbs swapped, the lean reversed."""
    m = lambda p: (64 - p[0], p[1])
    out = dict(spec)
    if "rot" in spec:
        out["rot"] = -spec["rot"]
    for key in ("legs", "legs_over"):
        if key in spec:
            out[key] = [(m(l[0]), m(l[1]), *l[2:]) for l in reversed(spec[key])]
    if "arms" in spec:
        out["arms"] = [(m(a), m(b)) for a, b in reversed(spec["arms"])]
    for key in ("head", "center"):
        if key in spec:
            out[key] = m(spec[key])
    return out


def sprint_cycle(extra: dict | None = None) -> list[tuple[str, dict]]:
    """RUN_FRAMES sprinting frames: a longer stride and arm swing than the run, the head further forward."""
    extra = extra or {}
    return [(f"sprint-{k + 1:02d}", {**running_spec(math.pi / 2 + 2 * math.pi * k / RUN_FRAMES, amp=1.24, lift=1.3),
                                      "head_dy": -2.3, **extra}) for k in range(RUN_FRAMES)]


def jockey_cycle(extra: dict | None = None) -> list[tuple[str, dict]]:
    """The defender's stance: side on, low, arms out wide, shuffling (the keeper's chasse step with the arms open)."""
    extra = extra or {}
    out = []
    for k in range(RUN_FRAMES):
        spec = sidestep_spec(2 * math.pi * k / RUN_FRAMES)
        spread = 0.5 + 0.5 * math.cos(2 * math.pi * k / RUN_FRAMES)
        spec["arms"] = [((19.4, 34.4), (8.5 - 1.5 * spread, 29.5)), ((44.6, 34.4), (55.5 + 1.5 * spread, 29.5))]
        spec["head_dy"] = -1.2
        out.append((f"jockey-{k + 1:02d}", {**spec, **extra}))
    return out


def move_poses(extra: dict | None = None) -> list[tuple[str, dict]]:
    """The richer set of moves (11.x): volley, bicycle kick, backheel, roulette, step-overs, chest control and one
    more celebration. All in the figure's own frame, facing up (-y)."""
    extra = extra or {}
    prop = {k: v for k, v in extra.items() if k in ("head_r", "torso", "limb")}
    trx = prop.get("torso", (15.5, 8.2))[0]
    shl, shr = (32 - (trx - 2.9), 34.4), (32 + (trx - 2.9), 34.4)
    # Volley in three beats: leaning away with the leg cocked, the leg whipped round at hip height, the turn after it.
    volley_wind = {"rot": -20.0, "bounce": 0.6, "head_dy": 0.5,
                   "legs": [((28.5, 37.0), (26.0, 33.0), 0.0), ((35.5, 37.0), (49.0, 45.5), 0.7)],
                   "arms": [(shl, (7.0, 29.0)), (shr, (56.0, 33.0))]}
    volley = {"rot": 24.0, "bounce": 0.9, "head_dy": -0.5,
              "legs": [((28.5, 37.0), (26.5, 34.0), 0.0), ((35.5, 37.0), (52.5, 23.5), 1.0)],
              "arms": [(shl, (6.0, 40.0)), (shr, (50.0, 46.5))]}
    volley_follow = {"rot": 40.0, "bounce": 0.5,
                     "legs": [((28.5, 37.0), (27.0, 33.0), 0.0), ((35.5, 37.0), (29.0, 19.5), 1.0)],
                     "arms": [(shl, (8.5, 44.5)), (shr, (46.5, 49.0))]}
    # Bicycle kick. He has his back to the target, so in his own frame he falls backwards (head toward +y, face to
    # the camera) and the striking leg comes over the body: the game draws this figure turned away from the shot.
    bicycle_jump = {"bounce": 0.9, "head_dy": 3.2, "torso": (trx * 0.92, 9.6),
                    "legs": [((28.5, 36.0), (27.0, 27.5), 0.3), ((35.5, 36.0), (37.5, 21.5), 0.9)],
                    "arms": [(shl, (7.5, 42.5)), (shr, (56.5, 42.5))]}
    bicycle = {"center": (32.0, 35.0), "torso": (trx * 0.62, 12.0), "head": (32.0, 50.5), "face_up": True, "collar": False,
               "rot": 0.0, "bounce": 1.3,
               "legs": [((29.0, 25.5), (23.5, 13.5), 0.2)],
               "legs_over": [((35.0, 25.5), (39.5, 40.0), 1.5)],
               "arms": [((24.0, 40.5), (9.5, 35.5)), ((40.0, 40.5), (54.5, 35.5))]}
    bicycle_land = {"center": (32.0, 35.0), "torso": (trx * 0.62, 12.5), "head": (32.0, 51.0), "face_up": True,
                    "collar": False, "rot": 0.0,
                    "legs": [((29.0, 25.0), (24.0, 9.5), 0.0), ((35.0, 25.0), (40.5, 10.5), 0.0)],
                    "arms": [((24.0, 41.0), (9.0, 47.0)), ((40.0, 41.0), (55.0, 47.0))]}
    # Backheel: standing on one leg, the other heel flicked back behind it.
    backheel = {"rot": 8.0, "head_dy": 0.3,
                "legs": [((28.5, 37.0), (27.5, 31.0), 0.0), ((35.5, 37.0), (30.0, 47.0), 0.5)],
                "arms": [(shl, (10.5, 31.0)), (shr, (52.5, 38.0))]}
    # Roulette: the sole on the ball, then the other foot drags it round. The game turns the figure a full circle.
    spin_a = {"rot": 18.0, "bounce": 0.3,
              "legs": [((28.5, 37.0), (30.5, 24.0), 0.6), ((35.5, 37.0), (38.5, 41.5), 0.0)],
              "arms": [(shl, (8.0, 28.0)), (shr, (55.5, 43.5))]}
    spin_b = {"rot": -18.0, "bounce": 0.3,
              "legs": [((28.5, 37.0), (25.5, 41.5), 0.0), ((35.5, 37.0), (33.5, 24.0), 0.6)],
              "arms": [(shl, (8.5, 43.5)), (shr, (56.0, 28.0))]}
    # Step-over: one leg swung out and round the ball, the shoulders dropping that way.
    feint_left = {"rot": -16.0, "head_dy": -0.5,
                  "legs": [((28.5, 37.0), (15.0, 29.0), 0.5), ((35.5, 37.0), (36.5, 33.0), 0.0)],
                  "arms": [(shl, (6.5, 38.5)), (shr, (53.5, 27.5))]}
    # Chest control: leaning back, chest out, arms wide for balance.
    chest = {"bounce": 0.7, "head_dy": 1.7, "torso": (trx + 0.6, 9.0),
             "legs": [((28.5, 37.0), (25.0, 33.0), 0.0), ((35.5, 37.0), (39.0, 33.0), 0.0)],
             "arms": [(shl, (4.5, 39.5)), (shr, (59.5, 39.5))]}
    # Both arms up, running to the fans.
    arms_up = {**running_spec(1.2), "bounce": 0.6, "arms": [(shl, (10.0, 13.5)), (shr, (54.0, 13.5))]}
    poses = (("volley-wind", volley_wind), ("volley", volley), ("volley-follow", volley_follow),
             ("bicycle-jump", bicycle_jump), ("bicycle", bicycle), ("bicycle-land", bicycle_land),
             ("backheel", backheel), ("spin-a", spin_a), ("spin-b", spin_b),
             ("feint-left", feint_left), ("feint-right", _mirror_spec(feint_left)),
             ("chest", chest), ("arms-up", arms_up))
    return [(name, {**spec, **prop}) for name, spec in poses]


def more_moves(extra: dict | None = None) -> list[tuple[str, dict]]:
    """Moves of 12.x: shielding the ball and turning, the jump of an aerial duel and the headed clearance, the block,
    hands on the head after a miss, and three celebrations (airplane, chest slide, team hug). Facing up (-y)."""
    extra = extra or {}
    prop = {k: v for k, v in extra.items() if k in ("head_r", "torso", "limb")}
    trx = prop.get("torso", (15.5, 8.2))[0]
    shl, shr = (32 - (trx - 2.9), 34.4), (32 + (trx - 2.9), 34.4)
    # Shield: side on to the marker (behind him, +y), low, legs wide, the near arm held back against him.
    shield = {"rot": -38.0, "head_dy": 0.8, "bounce": 0.2,
              "legs": [((28.5, 37.0), (22.0, 34.0), 0.0), ((35.5, 37.0), (41.5, 44.0), 0.0)],
              "arms": [(shl, (12.0, 30.0)), (shr, (50.0, 52.0))]}
    # Turning out of the shield: the shoulders coming round, the outside foot pushing off.
    shield_turn = {"rot": 26.0, "bounce": 0.4,
                   "legs": [((28.5, 37.0), (23.5, 42.0), 0.0), ((35.5, 37.0), (40.5, 27.0), 0.5)],
                   "arms": [(shl, (9.0, 41.0)), (shr, (54.0, 27.0))]}
    # Aerial duel: up in the air, knees tucked, both elbows raised in front of the face.
    jump = {"bounce": 1.6, "head_dy": -3.2, "head": (32.0, 28.0),
            "legs": [((29.0, 37.0), (28.5, 41.5), 0.9), ((35.0, 37.0), (35.5, 41.5), 0.9)],
            "arms": [(shl, (17.0, 15.0)), (shr, (47.0, 15.0))]}
    # Headed clearance: the neck snapping the ball away, the body arched back, the arms flung behind.
    clear = {"bounce": 1.2, "head_dy": -3.8, "rot": 0.0,
             "legs": [((29.0, 37.0), (27.0, 43.0), 0.6), ((35.0, 37.0), (37.0, 43.0), 0.6)],
             "arms": [(shl, (7.0, 44.0)), (shr, (57.0, 44.0))]}
    # Block: thrown at the shot, one leg stretched far across, the hands behind the back.
    block = {"rot": -10.0, "head_dy": 1.0, "bounce": 0.6,
             "legs": [((28.5, 37.0), (26.5, 44.0), 0.0), ((35.5, 37.0), (54.0, 26.0), 1.0)],
             "arms": [(shl, (28.0, 46.0)), (shr, (36.0, 46.0))]}
    # After a miss: both hands on the head.
    hands_head = {"head_dy": 0.4, "legs": [((28.5, 37.0), (27.5, 32.0), 0.0), ((35.5, 37.0), (36.5, 32.0), 0.0)],
                  "arms": [(shl, (20.5, 25.0)), (shr, (43.5, 25.0))]}
    # Airplane: running, arms straight out, banking to one side.
    airplane = {**running_spec(1.2), "rot": 24.0, "bounce": 0.6,
                "arms": [(shl, (2.0, 44.0)), (shr, (62.0, 26.0))]}
    # Chest slide: flat on the grass head first, head up, arms forward and wide.
    chest_slide = {"center": (32.0, 37.0), "torso": (trx * 0.62, 12.5), "head": (32.0, 20.0), "rot": 0.0,
                   "legs": [((29.0, 45.0), (26.0, 60.0), 0.0), ((35.0, 45.0), (38.0, 60.0), 0.0)],
                   "arms": [((24.0, 31.0), (10.0, 20.0)), ((40.0, 31.0), (54.0, 20.0))]}
    # Team hug: arms reaching forward round a teammate.
    hug = {"head_dy": -1.5, "legs": [((28.5, 37.0), (27.5, 31.0), 0.0), ((35.5, 37.0), (36.5, 31.0), 0.0)],
           "arms": [(shl, (22.5, 12.0)), (shr, (41.5, 12.0))]}
    poses = (("shield", shield), ("shield-r", _mirror_spec(shield)), ("shield-turn", shield_turn),
             ("aerial-jump", jump), ("head-clear", clear), ("block", block), ("block-r", _mirror_spec(block)),
             ("hands-head", hands_head), ("airplane", airplane), ("airplane-r", _mirror_spec(airplane)),
             ("chest-slide", chest_slide), ("hug", hug))
    return [(name, {**spec, **prop}) for name, spec in poses]


def keeper_move_poses() -> list[tuple[str, dict]]:
    """More of the goalkeeper: the spread at an attacker's feet, the tip over the bar, the low collect, the ball held
    to the chest and the goal kick with the foot."""
    kit = {"long_sleeves": True, "hand": GLOVE}
    shl, shr = (18.6, 34.4), (45.4, 34.4)
    actions = dict(action_poses())
    return [
        ("smother", {**kit, "center": (32.0, 37.0), "torso": (16.8, 9.0), "head_dy": -2.0, "boot_follow": True,
                     "legs": [((27.0, 39.0), (12.0, 47.0), 0.0), ((37.0, 39.0), (52.0, 47.0), 0.0)],
                     "arms": [(shl, (5.0, 22.0)), (shr, (59.0, 22.0))]}),
        ("tip-over", {**kit, "bounce": 1.3, "head_dy": 1.0,
                      "legs": [((28.5, 37.0), (27.0, 33.0), 0.2), ((35.5, 37.0), (37.0, 33.0), 0.2)],
                      "arms": [(shl, (13.0, 39.5)), (shr, (41.0, 9.0))]}),
        ("collect", {**kit, "head_dy": -4.0, "torso": (15.8, 9.6),
                     "legs": [((28.5, 38.0), (22.0, 41.5), 0.0), ((35.5, 38.0), (42.0, 41.5), 0.0)],
                     "arms": [(shl, (28.0, 20.0)), (shr, (36.0, 20.0))]}),
        ("hold", {**kit, "legs": [((28.5, 37.0), (27.5, 31.0), 0.0), ((35.5, 37.0), (36.5, 31.0), 0.0)],
                  "arms": [(shl, (27.5, 27.0)), (shr, (36.5, 27.0))]}),
        ("kick-wind", {**actions["kick-wind"], **kit}),
        ("kick", {**actions["kick"], **kit}),
        ("kick-follow", {**actions["kick-follow"], **kit}),
    ]


def keeper_dive(right: bool) -> dict:
    """Stretched dive to the keeper's left (screen left); the right dive mirrors every x."""
    m = (lambda p: (64 - p[0], p[1])) if right else (lambda p: p)
    spec = {
        "center": m((32.0, 33.0)), "rot": 0.0, "torso": (12.5, 8.6),
        "head": m((14.5, 32.5)), "head_r": 7.2, "collar": False, "long_sleeves": True, "hand": GLOVE, "boot_follow": True,
        "arms": [(m((22.0, 26.0)), m((4.5, 21.5))), (m((22.0, 40.0)), m((5.0, 42.0)))],
        "legs": [(m((42.0, 30.0)), m((60.0, 25.5))), (m((42.0, 37.0)), m((58.5, 44.0)))],
    }
    return spec


def keeper_poses() -> list[tuple[str, dict]]:
    """Goalkeeper set: ready stance, side shuffle, a dive in three beats each way (take-off, full stretch, on the
    ground), catch, punch and the overarm throw. Gloves and long sleeves throughout."""
    kit = {"long_sleeves": True, "hand": GLOVE}
    shl, shr = (18.6, 34.4), (45.4, 34.4)
    stand_legs = [((28.5, 37.0), (27.5, 31.0), 0.0), ((35.5, 37.0), (36.5, 31.0), 0.0)]
    out = [
        ("ready", {**kit, "torso": (16.2, 8.6), "head_dy": 1.0,
                   "legs": [((27.0, 37.0), (19.5, 37.0), 0.0), ((37.0, 37.0), (44.5, 37.0), 0.0)],
                   "arms": [(shl, (11.0, 25.0)), (shr, (53.0, 25.0))]}),
        ("catch", {**kit, "legs": stand_legs, "arms": [(shl, (27.0, 17.0)), (shr, (37.0, 17.0))]}),
        ("punch", {**kit, "head_dy": -2.0, "bounce": 1.0, "legs": stand_legs,
                   "arms": [(shl, (28.0, 11.0)), (shr, (36.0, 11.0))]}),
        ("throw", {**kit, "rot": -12.0, "legs": [((28.5, 37.0), (28.0, 24.0), 0.3), ((35.5, 37.0), (37.0, 45.0), 0.0)],
                   "arms": [(shl, (13.0, 22.0)), (shr, (53.0, 52.0))]}),
    ]
    for k, (pose, spec) in enumerate(sidestep_cycle(kit)):
        out.append((pose, spec))
    for right in (False, True):
        m = (lambda p: (64 - p[0], p[1])) if right else (lambda p: p)
        side = "right" if right else "left"
        takeoff = {**kit, "center": m((30.0, 34.0)), "rot": 22.0 if right else -22.0, "head": m((23.0, 30.0)),
                   "legs": [(m((28.5, 37.0)), m((31.0, 47.0)), 0.0), (m((35.5, 37.0)), m((45.0, 41.0)), 0.4)],
                   "arms": [(m((19.0, 32.0)), m((5.0, 23.0))), (m((43.0, 33.0)), m((12.0, 19.0)))]}
        landed = {**keeper_dive(right), "center": m((33.0, 36.0)), "head": m((16.5, 36.0)),
                  "arms": [(m((23.0, 30.0)), m((10.0, 33.0))), (m((23.0, 42.0)), m((11.0, 40.0)))],
                  "legs": [(m((43.0, 33.0)), m((56.0, 24.0)), 0.0), (m((43.0, 40.0)), m((55.0, 46.0)), 0.0)]}
        sg = 1 if right else -1
        # Weight shift: a quick side-step toward the ball, low, arms already going.
        load = {**kit, "center": m((30.5, 35.5)), "rot": 10.0 * sg, "head": m((28.0, 31.5)),
                "legs": [(m((28.5, 37.0)), m((17.0, 38.5)), 0.0), (m((35.5, 37.0)), m((40.0, 37.5)), 0.0)],
                "arms": [(m((19.0, 34.0)), m((9.0, 29.0))), (m((44.0, 34.0)), m((49.0, 29.0)))]}
        # Beaten: sprawled on the grass, arms and legs spread.
        sprawl = {**keeper_dive(right), "center": m((33.0, 36.0)), "head": m((16.5, 36.0)),
                  "arms": [(m((23.0, 30.0)), m((13.0, 17.0))), (m((23.0, 42.0)), m((13.0, 55.0)))],
                  "legs": [(m((43.0, 33.0)), m((58.0, 20.0)), 0.0), (m((43.0, 40.0)), m((58.0, 52.0)), 0.0)]}
        # Getting up: on the knees, one hand pushing off the grass.
        up = {**kit, "center": m((33.5, 36.0)), "rot": -14.0 * sg, "head": m((29.0, 32.0)),
              "legs": [(m((30.0, 38.0)), m((45.0, 41.0)), 0.0), (m((36.0, 38.0)), m((48.0, 29.0)), 0.0)],
              "arms": [(m((21.0, 34.0)), m((15.0, 44.0))), (m((44.0, 34.0)), m((30.0, 45.0)))]}
        out += [(f"dive-{side}-0", load), (f"dive-{side}-1", takeoff), (f"dive-{side}", keeper_dive(right)),
                (f"dive-{side}-3", landed), (f"dive-{side}-sprawl", sprawl), (f"dive-{side}-up", up)]
    return out


def flag_prop(hand_of, up: bool):
    """Assistant referee's flag: pole from the hand, red/yellow checked cloth (baked)."""
    def draw(cv: Canvas, L: Layers):
        hx, hy = hand_of()
        tip = (hx + 1.0, hy - 13.0) if up else (hx + 1.5, hy + 9.0)
        L.part("detail", lambda g: cv.capsule((hx, hy), tip, 0.75, g), (60, 64, 72), stroke=0.5)
        x0, y0 = tip[0], min(tip[1], hy) if up else tip[1] - 6.0
        cloth = cv.rect(x0, y0, x0 + 7.0, y0 + 5.5)
        L.paint("detail", cv.rect(x0, y0, x0 + 7.0, y0 + 5.5, 0.7), (11, 18, 29), 0.9)
        checks = ((np.floor((cv.x - x0) / 1.75) + np.floor((cv.y - y0) / 1.375)) % 2)[..., None]
        L.paint("detail", cloth, np.where(checks > 0, np.array((229, 57, 53), np.float32), np.array((242, 194, 48), np.float32)))
    return draw


def clipboard_prop(at):
    def draw(cv: Canvas, L: Layers):
        x, y = at
        L.part("detail", lambda g: cv.polygon([(x - 4, y - 6), (x + 4, y - 7), (x + 5, y + 4), (x - 3, y + 5)], g),
               (120, 88, 56), stroke=0.8)
        L.paint("detail", cv.polygon([(x - 2.8, y - 4.5), (x + 3, y - 5.3), (x + 3.8, y + 3), (x - 2, y + 3.8)]), (236, 238, 242))
        L.paint("detail", cv.rect(x - 1.4, y - 7.2, x + 1.6, y - 5.8), (60, 64, 72))
    return draw


def medbag_prop(hand_of):
    """The medic's red bag with a white cross, carried in the right hand."""
    def draw(cv: Canvas, L: Layers):
        x, y = hand_of()
        x, y = x + 1.5, y + 3.5
        L.part("detail", lambda g: cv.rrect(x - 5, y - 3.5, x + 5, y + 3.5, 1.5, g), (214, 52, 48), stroke=0.9)
        L.paint("detail", cv.rect(x - 0.8, y - 2.4, x + 0.8, y + 2.4), (255, 255, 255))
        L.paint("detail", cv.rect(x - 2.4, y - 0.8, x + 2.4, y + 0.8), (255, 255, 255))
    return draw


def back_cross_prop(cv: Canvas, L: Layers):
    """A red cross on the medic's back (between the shoulders, below the head)."""
    L.paint("detail", cv.rect(30.8, 39.0, 33.2, 45.0), (214, 52, 48))
    L.paint("detail", cv.rect(29.0, 40.8, 35.0, 43.2), (214, 52, 48))


def camera_prop(shooting: bool):
    def draw(cv: Canvas, L: Layers):
        if shooting:  # body at the face, long lens forward
            L.part("detail", lambda g: cv.rrect(26.5, 17.0, 37.5, 23.5, 1.5, g), (36, 40, 50), stroke=0.8)
            L.part("detail", lambda g: cv.capsule((32, 17.5), (32, 4.0), 3.0, g, 3.3), (226, 228, 232), stroke=0.8)
            L.paint("detail", cv.rect(28.6, 3.0, 35.4, 5.0), (30, 34, 44))
            L.paint("detail", cv.rect(28.8, 10.0, 35.2, 11.4), (190, 40, 40))
        else:  # hanging on the chest
            L.part("detail", lambda g: cv.rrect(27.0, 23.0, 37.0, 29.0, 1.5, g), (36, 40, 50), stroke=0.8)
            L.part("detail", lambda g: cv.circle(32, 22.5, 3.0, g), (30, 34, 44), stroke=0.7)
    return draw


def build_topdown():
    folder = OUT / "player"
    player_specs = run_cycle() + walk_cycle() + action_poses()
    frames, flats_player = layered_frames("player", player_specs)
    save_atlas(folder, "player-atlas", frames, cols=len(TD_LAYERS), extra=_td_meta())
    real = PROPORTIONS["real"]
    rframes_p, flats_real = layered_frames("player-real", run_cycle(real) + walk_cycle(real) + action_poses(real))
    save_atlas(folder, "player-real-atlas", rframes_p, cols=len(TD_LAYERS), extra={
        **_td_meta(), "note": _td_meta()["note"] + " Slimmer 'real' proportions (smaller head, narrower shoulders)."})

    keeper_specs = keeper_poses()
    kframes, flats_keeper = layered_frames("keeper", keeper_specs)
    save_atlas(OUT / "keeper", "keeper-atlas", kframes, cols=len(TD_LAYERS), extra=_td_meta())

    # Officials and staff.
    ref_specs = run_cycle({"yoke": True}) + walk_cycle({"yoke": True})
    stand = [((28.5, 37.0), (27.5, 31.0), 0.0), ((35.5, 37.0), (36.5, 31.0), 0.0)]
    # Showing a card: right arm straight up (the engine draws the card at the hand). The fourth official: both arms
    # up holding the substitution board (the engine draws the board's numbers above him).
    ref_specs += [("card", {"yoke": True, "legs": stand, "head_dy": -0.5, "arms": [((19.4, 34.4), (17.5, 38.5)), ((44.6, 34.4), (46.0, 14.0))]}),
                  ("board", {"yoke": True, "legs": stand, "arms": [((19.4, 34.4), (25.0, 17.0)), ((44.6, 34.4), (39.0, 17.0))]})]
    rframes, flats_ref = layered_frames("referee", ref_specs)

    def right_hand(spec):
        def at():
            cx, cy = spec.get("center", (32.0, 35.0))
            s = spec.get("s", 0.0)
            sh = _rot((cx + 12.6, cy - 0.6), -8.0 * s, (cx, cy))
            return _hand(sh, 1, s)
        return at

    ast_specs = []
    for pose, spec in run_cycle({"yoke": True}) + walk_cycle({"yoke": True}):
        spec = dict(spec)
        spec["props_top"] = [flag_prop(right_hand(spec), up=False)]
        ast_specs.append((pose, spec))
    for pose, spec in sidestep_cycle({"yoke": True}):
        spec = dict(spec)
        hand = spec["arms"][1][1]
        spec["props_top"] = [flag_prop(lambda h=hand: h, up=False)]
        ast_specs.append((pose, spec))
    up = {**running_spec(None), "yoke": True,
          "arms": [((19.4, 34.4), (17.0, 36.0)), ((44.6, 34.4), (45.5, 22.0))]}
    up["props_top"] = [flag_prop(lambda: (45.5, 22.0), up=True)]
    ast_specs.append(("flag-up", up))
    aframes, flats_ast = layered_frames("assistant", ast_specs)

    coach_base = {**running_spec(None), "torso": (16.6, 9.4), "tails": (32.0, 40.5, 13.0, 6.5),
                  "long_sleeves": True}
    coach_idle = {**coach_base, "arms": [((19.0, 34.6), (21.5, 29.0)), ((45.0, 34.6), (46.0, 37.5))],
                  "props_mid": [clipboard_prop((21.0, 27.5))]}
    coach_point = {**coach_base, "arms": [((19.0, 34.6), (21.5, 29.0)), ((45.0, 34.0), (49.0, 15.0))],
                   "props_mid": [clipboard_prop((21.0, 27.5))]}
    cframes, flats_coach = layered_frames("coach", [("idle", coach_idle), ("point", coach_point)])

    kneel_legs = [((28.5, 38.0), (28.0, 29.0)), ((35.5, 38.0), (36.5, 53.0))]
    photo_idle = {"legs": kneel_legs, "cap": True, "torso": (15.0, 8.6),
                  "arms": [((19.6, 34.0), (24.5, 28.0)), ((44.4, 34.0), (39.5, 28.0))], "props_mid": [camera_prop(False)]}
    photo_shoot = {"legs": kneel_legs, "cap": True, "torso": (15.0, 8.6), "head": (32.0, 30.0),
                   "arms": [((19.6, 34.0), (27.5, 19.0)), ((44.4, 34.0), (36.0, 13.0))], "props_top": [camera_prop(True)]}
    pframes, flats_photo = layered_frames("photographer", [("idle", photo_idle), ("shoot", photo_shoot)])

    # Medics: run with the bag; kneel to treat (arms forward, bag set down beside).
    med_specs = []
    for pose, spec in run_cycle({"long_sleeves": True}):
        spec = dict(spec)
        spec["props_mid"] = [back_cross_prop]
        spec["props_top"] = [medbag_prop(right_hand(spec))]
        med_specs.append((pose, spec))
    kneel = {"legs": kneel_legs, "torso": (15.0, 8.6), "long_sleeves": True, "head": (32.0, 31.0),
             "arms": [((19.6, 34.0), (26.0, 20.0)), ((44.4, 34.0), (38.0, 20.0))],
             "props_mid": [back_cross_prop], "props_under": [medbag_prop(lambda: (50.0, 38.0))]}
    med_specs.append(("kneel", kneel))
    mframes, flats_med = layered_frames("medic", med_specs)

    save_atlas(OUT / "officials", "officials-atlas", rframes + aframes + cframes + pframes + mframes, cols=len(TD_LAYERS),
               extra=_td_meta())
    return {"player": flats_player, "player-real": flats_real, "keeper": flats_keeper, "referee": flats_ref, "assistant": flats_ast,
            "coach": flats_coach, "photographer": flats_photo, "medic": flats_med}


def _td_meta():
    return {"note": "Top-down, facing up (-y), anchor 0.5/0.55. Stack socks, shirt, trim, skin, hair, detail. "
                    "Tint socks/shirt/trim (second kit colour: collar, cuffs)/skin/hair; detail is baked (outline, "
                    "boots, gloves, props, hair sheen)."}


# --- crowd (front view) ---------------------------------------------------------------------------------------------
CR = 24
HEAD = (12.0, 9.0, 3.9)


def _crowd_canvas():
    return Canvas(CR, CR)


def crowd_body(up: bool):
    cv = _crowd_canvas()
    L = Layers(cv, ["body"])
    if up:
        for sx, hand in ((6.6, (3.8, 4.6)), (17.4, (20.2, 4.6))):
            elbow = ((sx + hand[0]) / 2, (14 + hand[1]) / 2 + 0.6)
            L.paint("body", cv.capsule((sx, 14.0), elbow, 2.1, 0, 1.8), cv.dome(sx, 12, 4, 6, lo=0.7))
    else:
        for sx, hand in ((6.4, (5.0, 21.2)), (17.6, (19.0, 21.2))):
            L.paint("body", cv.capsule((sx, 14.5), hand, 2.0, 0, 1.7), cv.dome(sx, 18, 3, 6, lo=0.62))
    torso = np.maximum(cv.rrect(6.4, 12.4, 17.6, 26, 3.4), cv.ellipse(12, 14.2, 6.6, 3.0))
    L.paint("body", torso, cv.dome(12, 17, 6.5, 9, lo=0.66))
    L.paint("body", cv.ellipse(12, 12.6, 2.6, 1.0), 0.6)  # neckline
    return L.image("body")


# Hands on head ("so close!"): elbows out wide, hands on top of the head. The sleeves go on the body layer; the
# forearms and hands are their own frame, drawn after the hair.
HEAD_ARMS = (((6.4, 14.0), (2.6, 9.6), (8.6, 5.6)), ((17.6, 14.0), (21.4, 9.6), (15.4, 5.6)))


def crowd_body_head():
    cv = _crowd_canvas()
    L = Layers(cv, ["body"])
    for sh, elbow, _hand in HEAD_ARMS:
        L.paint("body", cv.capsule(sh, elbow, 2.1, 0, 1.8), cv.dome(sh[0], 11, 4, 5, lo=0.7))
    torso = np.maximum(cv.rrect(6.4, 12.4, 17.6, 26, 3.4), cv.ellipse(12, 14.2, 6.6, 3.0))
    L.paint("body", torso, cv.dome(12, 17, 6.5, 9, lo=0.66))
    L.paint("body", cv.ellipse(12, 12.6, 2.6, 1.0), 0.6)
    return L.image("body")


def crowd_hands_head(tone: str):
    cv = _crowd_canvas()
    L = Layers(cv, ["skin"])
    rgb = np.array(hex_rgb(tone), np.float32)
    for _sh, elbow, hand in HEAD_ARMS:
        L.paint("skin", cv.capsule(elbow, hand, 1.5, 0, 1.3), rgb * cv.dome(hand[0], hand[1], 4, 4, lo=0.72)[..., None])
        L.paint("skin", cv.circle(hand[0], hand[1], 1.6), rgb * cv.dome(hand[0], hand[1], 1.6, 1.6, lo=0.72)[..., None])
    return L.image("skin")


def crowd_skin(tone: str, up: bool):
    cv = _crowd_canvas()
    L = Layers(cv, ["skin"])
    rgb = np.array(hex_rgb(tone), np.float32)
    shade = lambda cx, cy, rx, ry: rgb * cv.dome(cx, cy, rx, ry, lo=0.72)[..., None]
    hx, hy, hr = HEAD
    if up:
        for sx, hand in ((6.6, (3.8, 4.6)), (17.4, (20.2, 4.6))):
            elbow = ((sx + hand[0]) / 2, (14 + hand[1]) / 2 + 0.6)
            L.paint("skin", cv.capsule(elbow, hand, 1.6, 0, 1.4), shade(hand[0], hand[1], 3, 5))
            L.paint("skin", cv.circle(hand[0], hand[1] - 0.6, 1.6), shade(hand[0], hand[1] - 0.6, 1.6, 1.6))
    else:
        for hand in ((5.0, 21.4), (19.0, 21.4)):
            L.paint("skin", cv.circle(hand[0], hand[1], 1.5), shade(hand[0], hand[1], 1.5, 1.5))
    L.paint("skin", cv.rect(10.4, hy + 2.0, 13.6, 13.0), rgb * 0.82)
    L.paint("skin", cv.circle(hx - hr + 0.2, hy + 0.4, 0.9), rgb * 0.85)
    L.paint("skin", cv.circle(hx + hr - 0.2, hy + 0.4, 0.9), rgb * 0.85)
    L.paint("skin", cv.ellipse(hx, hy, hr - 0.2, hr), shade(hx, hy, hr, hr))
    eye = np.array((28, 22, 18), np.float32)
    L.paint("skin", cv.ellipse(hx - 1.4, hy + 0.2, 0.45, 0.55), eye, 0.9)
    L.paint("skin", cv.ellipse(hx + 1.4, hy + 0.2, 0.45, 0.55), eye, 0.9)
    L.paint("skin", cv.ellipse(hx, hy + 2.0, 1.1, 0.35), rgb * 0.6, 0.8)
    return L.image("skin")


def crowd_hair(style: int):
    cv = _crowd_canvas()
    L = Layers(cv, ["hair"])
    hx, hy, hr = HEAD
    face = cv.ellipse(hx, hy + 1.3, hr - 0.9, hr - 1.2)
    cap = cv.circle(hx, hy - 0.4, hr + 0.35) * (cv.y < hy - 1.0)
    sides = cv.circle(hx, hy - 0.2, hr + 0.35) * (np.abs(cv.x - hx) > hr - 1.3) * (cv.y < hy + 1.0)
    short = np.maximum(cap, sides)
    if style == 1:      # short
        m = short
    elif style == 2:    # buzz
        m = cv.circle(hx, hy, hr + 0.15) * (cv.y < hy - 2.0)
    elif style == 3:    # side part with a fringe
        m = np.maximum(short, cv.polygon([(hx - hr, hy - 1.2), (hx + 1.5, hy - 3.6), (hx + hr, hy - 1.0), (hx - hr, hy)]))
    elif style == 4:    # curly
        m = short.copy()
        for a in np.linspace(math.pi, 2 * math.pi, 7):
            m = np.maximum(m, cv.circle(hx + math.cos(a) * hr, hy - 0.8 + math.sin(a) * hr, 1.6))
    elif style == 5:    # afro
        m = cv.ellipse(hx, hy - 1.4, hr + 2.0, hr + 1.6) * (cv.y < hy + 2.5)
    elif style == 6:    # long
        m = np.maximum(short, np.maximum(cv.rrect(hx - hr - 0.4, hy - 1, hx - hr + 1.9, hy + 6.4, 0.9),
                                          cv.rrect(hx + hr - 1.9, hy - 1, hx + hr + 0.4, hy + 6.4, 0.9)))
    else:               # bun
        m = np.maximum(short, cv.circle(hx, hy - hr - 1.1, 1.8))
    m = m * (1 - face)
    ang = np.arctan2(cv.y - hy, cv.x - hx)
    L.paint("hair", m, cv.dome(hx, hy - 1, hr + 2, hr + 2, lo=0.6) * (0.92 + 0.08 * np.sin(ang * 22)))
    return L.image("hair")


def crowd_cap():
    cv = _crowd_canvas()
    L = Layers(cv, ["cap"])
    hx, hy, hr = HEAD
    L.paint("cap", cv.circle(hx, hy - 0.2, hr + 0.4) * (cv.y < hy - 0.8), cv.dome(hx, hy - 1, hr, hr, lo=0.68))
    L.paint("cap", cv.ellipse(hx, hy - 0.6, hr + 1.6, 0.9), 0.55)
    L.paint("cap", cv.circle(hx, hy - hr - 0.1, 0.6), 0.5)
    return L.image("cap")


def _stripes(cv, axis, width):
    v = cv.x if axis == "x" else cv.y
    return np.where((np.floor(v / width) % 2) > 0, 0.55, 1.0)


def crowd_scarf(up: bool):
    cv = _crowd_canvas()
    L = Layers(cv, ["scarf"])
    if up:
        band = cv.polygon([(3.0, 2.2), (21.0, 2.2), (21.0, 5.0), (3.0, 5.0)])
        L.paint("scarf", band, _stripes(cv, "x", 2.0))
        for x in (2.4, 21.6):
            L.paint("scarf", cv.rect(x - 0.4, 5.0, x + 0.4, 7.0), 0.8)
    else:
        L.paint("scarf", cv.ellipse(12, 12.9, 4.6, 1.5), 0.9)
        L.paint("scarf", cv.rect(13.0, 12.6, 15.4, 21.0), _stripes(cv, "y", 1.7))
        L.paint("scarf", cv.rect(13.0, 21.0, 15.4, 22.2), 0.75)
    return L.image("scarf")


def crowd_flag(up: bool):
    cv = _crowd_canvas()
    L = Layers(cv, ["flag"])
    if up:
        pole, cloth = ((20.2, 5.4), (22.6, 0.4)), [(22.6, 0.4), (16.4, 0.9), (16.8, 4.2), (22.4, 3.6)]
    else:
        pole, cloth = ((5.0, 22.0), (1.6, 7.2)), [(1.6, 7.2), (7.4, 7.9), (7.0, 11.6), (1.9, 10.9)]
    L.paint("flag", cv.capsule(pole[0], pole[1], 0.45), 0.5)
    L.paint("flag", cv.polygon(cloth), 1.0)
    L.paint("flag", cv.polygon(cloth) * (cv.y > (cloth[0][1] + cloth[3][1]) / 2), 0.82)
    return L.image("flag")


def build_crowd():
    frames = [("crowd-body-down", crowd_body(False)), ("crowd-body-up", crowd_body(True)), ("crowd-body-head", crowd_body_head())]
    for pose, up in (("down", False), ("up", True)):
        for i, tone in enumerate(SKIN, 1):
            frames.append((f"crowd-skin-{i}-{pose}", crowd_skin(tone, up)))
    for i, tone in enumerate(SKIN, 1):
        frames.append((f"crowd-hands-{i}-head", crowd_hands_head(tone)))
    for i in range(1, 8):
        frames.append((f"crowd-hair-{i:02d}", crowd_hair(i)))
    frames += [("crowd-cap", crowd_cap()), ("crowd-scarf-down", crowd_scarf(False)), ("crowd-scarf-up", crowd_scarf(True)),
               ("crowd-flag-down", crowd_flag(False)), ("crowd-flag-up", crowd_flag(True))]
    save_atlas(OUT / "crowd", "crowd-atlas", frames, cols=8, write_frames=False, extra={
        "note": "Front view, 24x24 frames, figure feet below the frame (stands hide them). Stack body (tint shirt), "
                "skin-<tone>-<pose> (baked), hair-NN (tint hair colour) or cap (tint), then scarf/flag (tint). "
                "Skin tones and hair colours match src/GraficsEngine/crowdFigures.ts.",
        "skins": SKIN, "hairColors": ["#1b1410", "#3a2616", "#6b4423", "#a8742f", "#d8c08a", "#2b2b2b", "#777777"],
        "hairStyles": ["short", "buzz", "side-part", "curly", "afro", "long", "bun"],
    })
    return frames
