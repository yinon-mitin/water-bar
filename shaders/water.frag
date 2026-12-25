#version 440
// Draws what water.js worked out for this frame. The shapes are those of level(),
// edge() and paint() there: change both, and tests/parity.sh compares them.
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
layout(std140, binding = 0) uniform buf {
  mat4 qt_Matrix;
  float qt_Opacity;
  vec4 color;
  vec4 track;
  vec4 foam;
  vec4 box;     // width, height, corner radius, thickness of foam and dots
  vec4 state_;  // turn (eased), calm, full, high
  vec4 front;   // tip, even, body, turn as time 0..1
  vec4 more;    // rock, pool, sigma, scale of the wavelengths
  vec4 phase;   // of the four waves, 0..1
  vec4 extra;   // seconds since full, edge of the water without the extension
  mat4 hills0;  // relief at 32 places along the bar
  mat4 hills1;
  mat4 swells0; // x, direction, amplitude, id
  mat4 swells1;
};
const float TAU = 6.2831853;

float bell(float d, float s) { float q = d / s; return exp(-0.5 * q * q); }
float ease(float x) { x = clamp(x, 0.0, 1.0); float r = 2.0 - 2.0 * x; return x < 0.5 ? 4.0 * x * x * x : 1.0 - 0.5 * r * r * r; }
float noise(float n) { return fract(sin(mod(n, 1000.0) * 12.71 + 3.7) * 437.585); }
float wave(float x, float len, float phase) { return sin(TAU * (x / len - phase)); }
vec4 swell(int i) { return i < 4 ? swells0[i] : swells1[i - 4]; }
float hillAt(int i) { i = clamp(i, 0, 31); return i < 16 ? hills0[i / 4][i % 4] : hills1[(i - 16) / 4][i % 4]; }
float hill(float x) {
  float p = clamp(x / box.x, 0.0, 1.0) * 31.0; int i = int(floor(p)); float f = p - float(i);
  float a = hillAt(i - 1), b = hillAt(i), c = hillAt(i + 1), d = hillAt(i + 2);
  return b + 0.5 * f * (c - a + f * (2.0 * a - 5.0 * b + 4.0 * c - d + f * (3.0 * (b - c) + d - a)));
}
float edge(float x, float wider) {
  float d = front.x - x + wider, y = 0.0;
  if (d > 0.0) { float u = 1.0 - min(1.0, d / (22.0 + wider)); y = sqrt(1.0 - u * u) * mix(mix(0.62, 1.0, ease(d / front.z)), 1.0, front.y); }
  return mix(1.0, y, state_.x);
}
float level(float x, bool deep, float hillHere) {
  float s = more.w, lead = deep ? 26.0 * s : 0.0, calm = state_.y;
  float y = (deep ? 0.47 : 0.32) + (1.0 - calm) * (0.06 * (deep ? wave(x, 120.0 * s, phase.y) : wave(x, 80.0 * s, phase.x)) + hillHere);
  for (int i = 0; i < 8; i++) { vec4 q = swell(i); if (q.z > 0.0) y += state_.w * q.z * bell(x + lead - q.x, more.z * (q.y < 0.0 ? 0.75 : 1.0)); }
  y += calm * (more.x * cos(0.5 * TAU * clamp(x / more.y, 0.0, 1.0)) + 0.07 * wave(x + 2.0 * lead, 190.0 * s, phase.z) + 0.045 * wave(-x + 2.0 * lead, 120.0 * s, phase.w));
  y = max(y, 0.06);
  if (y > 0.8) y = 0.8 + 0.2 * (1.0 - exp(-(y - 0.8) / 0.2));
  return min(1.0, mix(y, 1.05, state_.z) * edge(x, deep ? 3.0 : 0.0));
}
// Colours arrive from QML already multiplied by their alpha.
void over(inout vec4 under, vec4 c, float a) { under = c * a + under * (1.0 - c.a * a); }

void main() {
  vec2 p = qt_TexCoord0 * box.xy;
  float x = p.x, up = box.y - p.y, px = max(fwidth(p.y), 0.0001);
  float here = hill(x), nearTop = box.y * level(x, false, here), deepTop = box.y * level(x, true, here);
  float nearSlope = dFdx(nearTop) / max(abs(dFdx(p.x)), 0.0001), deepSlope = dFdx(deepTop) / max(abs(dFdx(p.x)), 0.0001);
  float nearIn = (nearTop - up) / sqrt(1.0 + nearSlope * nearSlope), deepIn = (deepTop - up) / sqrt(1.0 + deepSlope * deepSlope);
  float dim = 1.0 - 0.5 * state_.y;

  vec4 c = vec4(0.0);
  over(c, track, 1.0);
  over(c, color, 0.38 * dim * clamp(deepIn / px + 0.5, 0.0, 1.0));
  over(c, color, dim * clamp(nearIn / px + 0.5, 0.0, 1.0));

  float wet = edge(x, 0.0), fine = box.w;
  for (int i = 0; i < 8; i++) {
    vec4 q = swell(i); float strong = 0.9 * q.z * (1.0 - state_.z);
    if (q.y < 0.0 || strong < 0.03 || abs(x - q.x) > 2.0 * more.z) continue;
    float crest = clamp(nearIn / px + 0.5, 0.0, 1.0) * clamp((1.8 * fine - nearIn) / px + 0.5, 0.0, 1.0);
    over(c, foam, dim * strong * bell(x - q.x - 4.0, 0.6 * more.z) * wet * crest);
    for (int j = 0; j < 13; j++) {
      float dx = q.x + (noise(float(j) + q.w * 13.0) - 0.55) * 2.4 * more.z;
      if (abs(x - dx) > 2.0 || dx < 1.0 || dx > box.x - 1.0) continue;
      float far = length(vec2(x - dx, nearTop - up - (3.0 + 3.0 * noise(float(j) * 5.0 + q.w + 0.5)) * fine));
      over(c, foam, dim * 0.75 * strong * bell(dx - q.x, 0.6 * more.z) * wet * wet * wet * clamp((0.8 * fine - far) / px + 0.5, 0.0, 1.0));
    }
  }

  float mist = front.w;
  if (mist > 0.0 && mist < 1.0) for (int k = -1; k <= 1; k++) {
    float i = floor(x / box.x * 46.0) + float(k); if (i < 0.0 || i > 45.0) continue;
    float mx = box.x * (i + noise(i)) / 46.0, u = (mist - 0.45 * noise(i + 50.0)) / 0.5;
    if (mx < extra.y + 6.0 || u <= 0.0 || u >= 1.0) continue;
    float far = length(vec2(x - mx - 5.0 * sin(u * 5.0 + i), p.y - box.y * (0.72 - 0.75 * u)));
    over(c, color, dim * 0.75 * sin(0.5 * TAU * u) * clamp(((0.7 + 0.9 * noise(i + 9.0)) * fine - far) / px + 0.5, 0.0, 1.0));
  }

  if (extra.x > 0.6 && extra.x < 1.9) over(c, foam, 0.65 * bell(x / box.x + 0.2 - 1.5 * (extra.x - 0.6) / 1.1, 0.05));

  vec2 corner = abs(p - 0.5 * box.xy) - 0.5 * box.xy + box.z;
  float outside = length(max(corner, 0.0)) + min(max(corner.x, corner.y), 0.0) - box.z;
  fragColor = c * clamp(0.5 - outside / px, 0.0, 1.0) * qt_Opacity;
}
