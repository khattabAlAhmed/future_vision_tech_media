// What a surface is made of. A scene's material() returns one of these.

#define KIND_SOLID 0   // paint, plaster, enamel: a colour under a clear coat
#define KIND_METAL 1
#define KIND_GLASS 2   // clear or tinted glass that light bends through
#define KIND_PANE 3    // stained glass lit from behind: glows, and colours light

struct Mat {
  int kind;
  vec3 color;   // the colour of the body, the metal, or the glass
  float rough;  // 0 mirror, .1 polished, .3 satin, .6 chalk
  float coat;   // how much the clear coat reflects face on (solid only)
  vec3 glow;    // light it gives off by itself
};

Mat solid(vec3 color, float rough, float coat) { return Mat(KIND_SOLID, color, rough, coat, vec3(0)); }
Mat metal(vec3 color, float rough) { return Mat(KIND_METAL, color, rough, 1., vec3(0)); }
// `tint` is what is left of white light after about one unit of glass.
Mat glass(vec3 tint) { return Mat(KIND_GLASS, tint, 0., .04, vec3(0)); }
Mat pane(vec3 color, float brightness) { return Mat(KIND_PANE, color, .1, .04, color * brightness); }
Mat glowing(vec3 color, float brightness) { return Mat(KIND_SOLID, color, .3, .04, color * brightness); }
