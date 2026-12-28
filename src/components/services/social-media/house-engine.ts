import type { PictureFile } from "../shared/pictures.ts";
import type { Lamp, Rgb } from "./lamps.ts";
import {
  houses,
  thumbsPicture,
  type HouseWindow,
  type View,
} from "./pictures.ts";
import { columns, dayCount } from "./plan.ts";

// The light of the house (spec 0023.8, AC-H4). The dusk was drawn once, and
// the lamp of every room once. Here they are added up as light, each window
// with its own colour and strength, then brought to the screen by one curve.
// Free of React and of `@/`, because scripts/art/social-stills.mjs draws the
// still pictures with this same file.

type Gl = WebGLRenderingContext | WebGL2RenderingContext;

/**
 * The part of the house's picture on the canvas: left, top, width and height,
 * from 0 to 1. A width below 0 mirrors it.
 */
export type Part = readonly [number, number, number, number];

export interface HouseLight {
  draw: (part: Part, lamps: readonly Lamp[], dusk: Rgb, seed?: number) => void;
  free: () => void;
}

const vertexShader = `attribute vec2 a;varying vec2 u;
void main(){u=vec2(a.x+1.,1.-a.y)/2.;gl_Position=vec4(a,0,1);}`;

// D holds, for each window: its light, the box of its room, and which small
// picture stands in it. X and Y are the middles of the columns and rows.
//
// Past the reader's start the sky goes on, mirrored. Past the end, beside the
// house, the last column of the picture holds, so nothing of the house comes
// twice. The light at a pixel belongs to the nearest window of its group, so
// two neighbours never share a picture. The lamp itself is a warm white in
// every room, and the colour lives in the glow round it. Behind the glass the
// light is calmer and less tinted, so the small picture stays readable.
const fragmentShader = `precision highp float;varying vec2 u;
uniform sampler2D B,L,T,D;uniform vec4 view;uniform vec3 dusk;uniform float X[5],Y[6],gain,seed,shape,edge;
vec3 dec(vec3 c){return pow(c,vec3(2.2));}
vec4 at(float c,float r,float k){return texture2D(D,vec2((c+.5)/5.,(k*6.+r+.5)/18.));}
float h21(vec2 p){p=fract(p*vec2(127.34,311.21));p+=dot(p,p+34.45);return fract(p.x*p.y);}
void main(){
  vec2 p=view.xy+u*view.zw;
  p.x=min(abs(p.x),1.-edge);p.y=1.-abs(1.-abs(p.y));
  float c=(p.x-X[0])/(X[1]-X[0]),r=(p.y-Y[0])/(Y[1]-Y[0]);
  for(int i=1;i<4;i++)if(p.x>X[i])c=float(i)+(p.x-X[i])/(X[i+1]-X[i]);
  for(int i=1;i<5;i++)if(p.y>Y[i])r=float(i)+(p.y-Y[i])/(Y[i+1]-Y[i]);
  vec3 sum=vec3(0);
  for(int i=0;i<4;i++){
    float g=float(i),b=mod(g,2.),a=floor(g/2.),kx=(c-b)*.5,ky=(r-a)*.5;
    float fx=smoothstep(.36,.64,fract(kx)),fy=smoothstep(.36,.64,fract(ky)),x0=b+2.*floor(kx),y0=a+2.*floor(ky);
    float xa=clamp(x0,b,4.-b),xb=clamp(x0+2.,b,4.-b),ya=clamp(y0,a,4.+a),yb=clamp(y0+2.,a,4.+a);
    vec3 col=mix(mix(at(xa,ya,0.).rgb,at(xb,ya,0.).rgb,fx),mix(at(xa,yb,0.).rgb,at(xb,yb,0.).rgb,fx),fy);
    sum+=col*dec(texture2D(L,vec2(p.x,(clamp(p.y,.001,.999)+g)/4.)).rrr);
  }
  sum*=gain;
  float m=max(sum.r,max(sum.g,sum.b));sum=mix(sum,vec3(1.,.87,.66)*m,.1*smoothstep(.3,1.3,m));
  float cx=clamp(floor(c+.5),0.,4.),cy=clamp(floor(r+.5),0.,5.);
  vec4 box=at(cx,cy,1.),pic=at(cx,cy,2.);vec2 q=(p-box.xy)/box.zw;
  float s=box.z/box.w*shape;vec2 t=clamp((q-.5)*(s<1.?vec2(s,1.):vec2(1.,1./s))*.97+.5,.02,.98);if(view.z<0.)t.x=1.-t.x;
  vec3 k=dec(texture2D(T,vec2((t.x+pic.x)/12.,t.y)).rgb);
  if(pic.y>0.&&q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){
    vec2 e=smoothstep(vec2(0),vec2(.05),q)*smoothstep(vec2(0),vec2(.05),1.-q);
    float n=max(sum.r,max(sum.g,sum.b));vec3 l=mix(sum,vec3(1.,.93,.8)*n,.45);l/=1.+n*.35;
    sum=mix(sum,l*(.06+k*1.95)*(1.12-.4*q.y*q.y),pic.y*e.x*e.y);
  }
  vec3 o=dec(texture2D(B,p).rgb)*dusk+sum;
  o=o*(1.+o/4.)/(1.+o*.86);
  o=pow(clamp(o,0.,1.),vec3(1./2.2));
  gl_FragColor=vec4(o+(h21(gl_FragCoord.xy+seed*17.)-.5)/200.,1);
}`;

/** The canvas's one context, or null in a browser that has none to give. */
function graphicsOf(canvas: HTMLCanvasElement): Gl | null {
  const options: WebGLContextAttributes = {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: "low-power",
  };
  const two = canvas.getContext("webgl2", options);
  if (two) return two;
  const one = canvas.getContext("webgl", options);
  return one?.getExtension("OES_texture_float") ? one : null;
}

const isTwo = (gl: Gl): gl is WebGL2RenderingContext => "RGBA32F" in gl;

function programOf(gl: Gl): WebGLProgram | null {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertexShader],
    [gl.FRAGMENT_SHADER, fragmentShader],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

/** Both houses of the page read the same files, each once. */
const files = new Map<string, Promise<Blob>>();
function fileOf({ src }: PictureFile): Promise<Blob> {
  const known = files.get(src);
  if (known) return known;
  const coming = fetch(src).then((answer) => {
    if (!answer.ok) throw new Error(`${src} did not come`);
    return answer.blob();
  });
  files.set(src, coming);
  coming.catch(() => files.delete(src));
  return coming;
}

/** The windows stand by hand, so a column's or a row's middle is measured. */
const middle = (windows: readonly HouseWindow[], from: 0 | 1): number =>
  windows.reduce((sum, { box }) => sum + box[from] + box[from + 2]! / 2, 0) /
  windows.length;

/**
 * Gets the house ready to draw. Null without graphics; rejects when a picture
 * does not come. Lamps are drawn as they are in the moment of `draw`.
 */
export async function lightHouse(
  canvas: HTMLCanvasElement,
  view: View,
): Promise<HouseLight | null> {
  const gl = graphicsOf(canvas);
  const program = gl && !gl.isContextLost() && programOf(gl);
  if (!gl || !program) return null;
  const { base, light, gain, windows, width, height } = houses[view];
  const pictures = await Promise.all(
    [base, light, thumbsPicture.webp].map(async (file) =>
      createImageBitmap(await fileOf(file), {
        colorSpaceConversion: "none",
        premultiplyAlpha: "none",
      }),
    ),
  );
  if (gl.isContextLost()) return null;

  gl.useProgram(program);
  const corners = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  const corner = gl.getAttribLocation(program, "a");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

  const place = (name: string) => gl.getUniformLocation(program, name);
  ["B", "L", "T", "D"].forEach((name, i) => gl.uniform1i(place(name), i));
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  const newTexture = (unit: number, filter: number) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    const set = (name: number, value: number) =>
      gl.texParameteri(gl.TEXTURE_2D, name, value);
    set(gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    set(gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    set(gl.TEXTURE_MIN_FILTER, filter);
    set(gl.TEXTURE_MAG_FILTER, filter);
    return texture;
  };
  const textures = pictures.map((picture, unit) => {
    const texture = newTexture(unit, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, picture);
    picture.close();
    return texture;
  });
  // The thumbs are drawn far smaller than they are.
  if (isTwo(gl)) {
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      gl.LINEAR_MIPMAP_LINEAR,
    );
  }
  textures.push(newTexture(3, gl.NEAREST));

  const rows = dayCount / columns;
  const across = Array.from({ length: columns }, (_, column) =>
    middle(
      windows.filter((_, i) => i % columns === column),
      0,
    ),
  );
  const down = Array.from({ length: rows }, (_, row) =>
    middle(windows.slice(row * columns, (row + 1) * columns), 1),
  );
  gl.uniform1fv(place("X"), across);
  gl.uniform1fv(place("Y"), down);
  gl.uniform1f(place("gain"), gain.light);
  gl.uniform1f(place("shape"), width / height);
  gl.uniform1f(place("edge"), 0.5 / width);
  const data = new Float32Array(columns * rows * 3 * 4);
  windows.forEach(({ room }, i) => data.set(room, (dayCount + i) * 4));
  const [viewAt, duskAt, seedAt] = ["view", "dusk", "seed"].map(place);

  return {
    draw(part, lamps, dusk, seed = 0) {
      if (gl.isContextLost()) return;
      lamps.forEach(({ rgb: [r, g, b], glow, thumb }, i) => {
        data.set([r * glow, g * glow, b * glow, 1], i * 4);
        data.set([Math.max(0, thumb), thumb < 0 ? 0 : 1], (60 + i) * 4);
      });
      gl.activeTexture(gl.TEXTURE3);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        isTwo(gl) ? gl.RGBA32F : gl.RGBA,
        columns,
        rows * 3,
        0,
        gl.RGBA,
        gl.FLOAT,
        data,
      );
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform4f(viewAt!, ...part);
      const [r, g, b] = dusk;
      gl.uniform3f(duskAt!, r * gain.base, g * gain.base, b * gain.base);
      gl.uniform1f(seedAt!, seed % 61);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    free() {
      for (const texture of textures) gl.deleteTexture(texture);
      gl.deleteBuffer(corners);
      gl.deleteProgram(program);
    },
  };
}
