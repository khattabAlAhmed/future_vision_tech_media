// What a scene file fills in: field() with its shapes, material() with what
// they are made of, and camera(). See art/README.md.

float solidD, glassD, soakD;
int solidId, glassId;
// Put a shape in the scene. `id` is any number from 0 up that material() knows.
void add(float d, int id) { if (d < solidD) { solidD = d; solidId = id; } }
void addGlass(float d, int id) { if (d < glassD) { glassD = d; glassId = id; } }
// Speed: `if (!skip(box(...))) { detailed shapes }`. The box must hold them all.
bool skip(float bound) {
  if (bound < .12) return false;
  solidD = min(solidD, bound);
  return true;
}
void shapes(vec3 p);
Mat material(int id, vec3 p, vec3 n);
void camera();
void field(vec3 p) {
  solidD = 1e4; glassD = 1e4; soakD = 1e4;
  solidId = 0; glassId = 0;
  shapes(p);
}
