// Shared by both worlds: the camera frame, and lamps placed by what the
// viewer sees. Light directions are given as (left, up, toward the viewer) on
// screen, so the key light always comes from the upper left, whatever the
// scene's camera does (spec 0021, AC-2).

// Set once per picture: the key light (upper left) and the rim light (behind,
// on the right). A scene moves them with KEY_FROM and RIM_FROM.
vec3 keyDir, rimDir;

vec3 camPos, camRight, camUp, camForward, camBack;

// Set the camera: where it stands, what it looks at, and how long the lens is
// (2 is wide, 3 is a calm product shot, 5 is flat and far).
float camLens = 3.;
void look(vec3 from, vec3 at, float lens) {
  camPos = from;
  camLens = lens;
  camForward = normalize(at - from);
  camRight = normalize(cross(camForward, vec3(0, 1, 0)));
  camUp = cross(camRight, camForward);
  vec3 b = vec3(-camForward.x, 0, -camForward.z);
  // Looking straight down there is no "toward": use the top of the picture.
  camBack = dot(b, b) > 1e-4 ? normalize(b) : normalize(-vec3(camUp.x, 0, camUp.z));
}
vec3 onScreen(vec3 d) { return normalize(-camRight * d.x + vec3(0, d.y, 0) + camBack * d.z); }

// A soft rectangular lamp seen in a reflection: 1 inside, 0 outside.
float lamp(vec3 d, vec3 dir, vec2 half2, float soft) {
  float z = dot(d, dir);
  if (z <= 0.) return 0.;
  mat3 m = basis(dir);
  vec2 q = abs(vec2(dot(d, m[0]), dot(d, m[1])) / z) - half2;
  return smoothstep(soft, 0., max(q.x, q.y));
}
