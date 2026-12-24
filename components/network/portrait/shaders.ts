import { CELLS } from "./figure";

/** The kinds of things that are drawn, in the order of drawing. */
export const KIND = { farLink: 0, farNode: 1, cell: 2, link: 3, node: 4 };

/**
 * Runs once per point. The photo says how large a cell is, the relief how far
 * forward it sits. Then the head turns around the neck, and the shoulders follow
 * a little. `A` is the look that goes, `B` the one that comes.
 */
export const VERTEX = `#version 300 es
precision highp float;
precision highp int;
const float PI = 3.14159265;
const float TILE = 1.0 / ${CELLS}.0;
/* White in the relief, see scripts/portrait-photo.py. */
const float RELIEF = 0.35;
const float NECK = 0.58;
const float EYE_DISTANCE = 2.4;

layout(location = 0) in vec3 point;
uniform int kind;
uniform sampler2D photoA, photoB, reliefA, reliefB;
uniform float change, solid, scatter, size;
uniform vec2 turn, gaze, cursor;
uniform vec4 eyesA, eyesB;
uniform vec2 glasses;

out vec2 place;
out float cellSize, mixed, tone, glow, strength;

/* 1 on what lights up in the eyes: pupils, or a light that glides over glasses. */
float eyeLight(vec4 eyes, float glass) {
  float light = 0.0;
  for (int i = 0; i < 2; i++) {
    vec2 eye = i == 0 ? eyes.xy : eyes.zw;
    vec2 pupil = eye + gaze * vec2(0.012, -0.006);
    float iris = 1.0 - smoothstep(0.0055, 0.009, distance(point.xy, pupil));
    vec2 inLens = abs(point.xy - eye - vec2(0.0, 0.012)) / vec2(0.046, 0.032);
    float lens = step(max(inLens.x, inLens.y), 1.0);
    float slant = point.x - eye.x + (point.y - eye.y) * 0.7 - gaze.x * 0.05;
    float streak = 1.0 - smoothstep(0.005, 0.011, abs(slant));
    light = max(light, mix(iris, lens * streak, glass));
  }
  return light;
}

void main() {
  bool far = kind == ${KIND.farLink} || kind == ${KIND.farNode};
  bool cell = kind == ${KIND.cell};
  float chance = point.z;
  /* Every cell changes at its own moment. */
  mixed = smoothstep(0.0, 1.0, clamp(change * 1.6 - chance * 0.6, 0.0, 1.0));
  vec2 form = mix(texture(reliefA, point.xy).rg, texture(reliefB, point.xy).rg, mixed);
  float level = log2(float(textureSize(photoB, 0).x) * TILE);
  tone = mix(textureLod(photoA, point.xy, level).r, textureLod(photoB, point.xy, level).r, mixed);
  float person = far ? 1.0 : form.g;
  float open = 1.0 - solid;

  vec3 at = vec3(point.x - 0.5, 0.5 - point.y, far ? -0.75 + chance * 0.5 : form.r * RELIEF);
  /* A little out of line, or the even grid would show. */
  float angle = chance * 14.0 * PI;
  vec2 way = vec2(cos(angle), sin(angle));
  if (cell) at.xy += way * TILE * 0.18 * open;
  if (!far) at += vec3(way, chance - 0.5) * (scatter + sin(mixed * PI) * 0.05 * open);
  if (!far && !cell) at.z += 0.004;

  float share = far ? 1.0 : mix(1.0, 0.3, smoothstep(NECK, NECK + 0.16, point.y));
  vec2 angles = turn * share;
  float s = sin(angles.x), c = cos(angles.x);
  at.xz = vec2(at.x * c + at.z * s, at.z * c - at.x * s);
  float neck = 0.5 - NECK;
  s = sin(angles.y); c = cos(angles.y);
  at.y -= neck;
  at.yz = vec2(at.y * c + at.z * s, at.z * c - at.y * s);
  at.y += neck;
  at.xy *= EYE_DISTANCE / (EYE_DISTANCE - at.z * open);
  gl_Position = vec4(at.xy * 2.0, -at.z, 1.0);

  place = point.xy;
  glow = 0.0;
  float tile = size * TILE;
  if (cell) {
    float light = mix(eyeLight(eyesA, glasses.x), eyeLight(eyesB, glasses.y), mixed);
    glow = open * light * step(0.5, person);
    /* Dark cells touch each other, light ones leave a gap. */
    float round = tile * mix(1.4, 1.05, tone) * smoothstep(0.2, 0.6, person);
    cellSize = mix(max(round, glow * tile * 1.5), person > 0.01 ? tile + 1.5 : 0.0, solid);
    strength = 1.0 - smoothstep(0.0, 0.5, scatter);
  } else if (far) {
    cellSize = size * mix(0.012, 0.03, chance);
    /* Fades out towards the edge of the canvas. */
    vec2 edge = min(point.xy, 1.0 - point.xy);
    strength = 0.16 * smoothstep(0.06, 0.3, min(edge.x, edge.y));
    /* Not behind the figure, where it would shine through between the cells. */
    strength *= 1.0 - smoothstep(0.0, 0.5, textureLod(reliefB, point.xy, 4.5).g);
  } else {
    cellSize = tile * mix(1.0, 2.2, chance);
    /* Brighter near the cursor, and quiet on the face. */
    float near = 1.0 - smoothstep(0.05, 0.3, distance(point.xy, cursor));
    float face = 1.0 - smoothstep(0.12, 0.2, distance(point.xy, vec2(0.5, 0.42)));
    strength = step(0.6, person) * open * (0.3 + 0.7 * near) * mix(1.0, 0.35, face);
  }
  gl_PointSize = cellSize;
  /* Nothing to see: move it out of the picture. Not one end of a fibre, though. */
  bool line = kind == ${KIND.link} || kind == ${KIND.farLink};
  if (!line && (cellSize < 0.3 || strength < 0.01)) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}`;

/** Runs once per pixel of a cell. The page multiplies the colors with its ground. */
export const FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
uniform int kind;
uniform sampler2D photoA, photoB;
uniform float solid, size;
uniform vec3 ink, light;
in vec2 place;
in float cellSize, mixed, tone, glow, strength;
out vec4 color;

void main() {
  bool line = kind == ${KIND.farLink} || kind == ${KIND.link};
  bool cell = kind == ${KIND.cell};
  vec2 from = line ? vec2(0.0) : gl_PointCoord - 0.5;
  float edge = length(from);
  vec3 paint = kind == ${KIND.link} || kind == ${KIND.node} ? light : ink;
  if (cell) {
    /* A round cell closes up to a square piece of the photo. */
    edge = mix(edge, max(abs(from.x), abs(from.y)), solid);
    vec2 here = place + from * cellSize / size;
    vec3 photo = mix(texture(photoA, here).rgb, texture(photoB, here).rgb, mixed);
    /* More contrast than the photo, so the face stays clear in single cells. */
    vec3 round = mix(ink, vec3(1.0), smoothstep(0.2, 0.98, tone));
    paint = mix(mix(round, light, glow), photo, solid);
  }
  float soft = 1.0 / max(cellSize, 1.0);
  float inside = line ? 1.0 : 1.0 - smoothstep(0.5 - soft, 0.5, edge);
  if (cell) inside = mix(inside, 1.0, step(0.98, solid));
  float cover = inside * strength;
  if (cover < 0.02) discard;
  color = vec4(paint * cover, cover);
}`;
