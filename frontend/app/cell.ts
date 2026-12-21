import * as T from "three";
export function renderCell(canvas: HTMLCanvasElement, paused: () => boolean) {
  const gl = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  gl.setSize(1260, 1260, false);
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(36, 1, 0.1, 100);
  cam.position.z = 4.12;
  let seed = 88;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const { sin, cos, pow, abs } = Math;
  const cell = new T.Group();
  scene.add(cell);
  function radius(x: number, y: number, z: number, n: number) {
    return (
      1 +
      0.044 * sin(4 * x + 2 * z) * cos(5 * y + 1) +
      0.027 * cos(x * 7 - y * 3 + z * 6) +
      0.021 * sin(7 * y + 2 * x - z) * sin(6 * x - z * 4) +
      n *
        (0.009 * sin(24 * x + sin(y * 18)) * cos(25 * y + 6 * z) +
          0.004 * sin(52 * z + 9 * y) * sin(57 * x))
    );
  }
  function shell(scale: number, nucleus: boolean, inner = false) {
    const geo = new T.SphereGeometry(1, 320, 220);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        y = pos.getY(i),
        z = pos.getZ(i),
        r = scale * radius(x, y, z, inner ? 0.35 : 1);
      pos.setXYZ(i, x * r, y * r, z * r);
    }
    geo.computeVertexNormals();
    const mat = new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: {
        core: { value: +nucleus },
        strength: { value: inner ? 0.38 : 1 },
      },
      vertexShader: `varying vec3 v,n,d;void main(){v=position; n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);d=-p.xyz;gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying vec3 v,n,d;uniform float core,strength;
 float hash(vec3 a){a=fract(a*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 float noise(vec3 p){vec3 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),u.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),u.x),u.y),
 mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),u.x),mix(hash(i+vec3(0,1,1)),hash(i+1.),u.x),u.y),u.z);}
 void main(){
 vec3 p=normalize(v);float f=abs(dot(normalize(n),normalize(d)));
 float rim=pow(1.-f,3.);float light=.6+.4*sin(4.*p.x-3.*p.y+p.z);
 float a=noise(p*6.);float b=noise(p*18.+3.*a);float c=noise(p*53.+4.*b);float e=noise(p*160.+5.*c);
 float s=(.04+rim*1.55+pow(1.-f,1.5)*.32)*(.46+light)*(.28+b+c*.5+e*.6);
 vec3 col=mix(vec3(.09,.59,.64),vec3(.64,1.,.56),smoothstep(-.55,.94,p.y-p.x+.38*b));
 if(core>.5){col=mix(vec3(.25,.09,.64),vec3(.83,.62,1.),c*c);
 s=(.12+pow(.54*b+.46*c,3.)*3.1+rim)*(.15+e*1.5)*(.32+light);}
 gl_FragColor=vec4(col,s*strength);}`,
    });
    const obj = new T.Mesh(geo, mat);
    if (nucleus) obj.position.set(0.025, 0.012, 0.13);
    cell.add(obj);
  }
  shell(1, false);
  shell(0.958, false, true);
  shell(0.455, true);
  shell(0.4, true, true);
  const coords: number[] = [],
    colors: number[] = [],
    sizes: number[] = [];
  function dot(
    x: number,
    y: number,
    z: number,
    s: number,
    color: number,
    lum: number,
  ) {
    coords.push(x, y, z);
    const c = new T.Color(color);
    colors.push(c.r * lum, c.g * lum, c.b * lum);
    sizes.push(s);
  }
  for (let i = 0; i < 80000; i++) {
    const z = rand() * 2 - 1,
      t = rand() * 6.283,
      r = Math.sqrt(1 - z * z),
      x = cos(t) * r,
      y = sin(t) * r;
    const core = i < 21000,
      out = i > 76000;
    const k = out
      ? 1.1 + rand() * 0.95
      : core
        ? 0.45 * (1 - pow(rand(), 4))
        : radius(x, y, z, 1) * (1 - pow(rand(), 4) * 0.55);
    dot(
      k * x,
      k * y,
      k * z,
      1 + rand() ** 5 * (out ? 8 : core ? 6 : 5),
      core ? 0xb399ff : y - x + rand() > 0.75 ? 0xbfff89 : 0x62f6ed,
      rand() ** 3 * (out ? 0.65 : 1.4),
    );
  }
  for (let i = 0; i < 190; i++) {
    const a = rand() * 6.28,
      h = 0.46 + rand() * 0.46,
      x = cos(a) * h,
      y = sin(a) * h,
      z = (rand() - 0.5) * 0.6;
    dot(x, y, z, 12 + rand() * 29, 0x55fadd, 0.18);
    dot(x, y, z, 3 + rand() * 7, rand() > 0.55 ? 0xc5ff87 : 0x7dffe7, 0.86);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
  g.setAttribute("tint", new T.Float32BufferAttribute(colors, 3));
  g.setAttribute("size", new T.Float32BufferAttribute(sizes, 1));
  const points = new T.Points(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `attribute vec3 tint;attribute float size;varying vec3 c;void main(){c=tint;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=size;}`,
      fragmentShader: `varying vec3 c;void main(){gl_FragColor=vec4(c,pow(max(0.,1.-length(gl_PointCoord-.5)*2.),1.7));}`,
    }),
  );
  cell.add(points);
  let id = 0,
    mx = 0,
    my = 0,
    last = 0,
    angle = 0;
  canvas.onpointermove = (e) => {
    mx = e.offsetX / canvas.clientWidth - 0.5;
    my = e.offsetY / canvas.clientHeight - 0.5;
  };
  function frame(t: number) {
    if (
      !last ||
      (!paused() && t - last > 42 && canvas.getBoundingClientRect().bottom > 0)
    ) {
      angle += 0.0016;
      last = t || 1;
      cell.rotation.y +=
        (sin(angle) * 0.45 + mx * 0.45 - cell.rotation.y) * 0.06;
      cell.rotation.x +=
        (cos(angle) * 0.12 + my * 0.35 - cell.rotation.x) * 0.06;
      points.rotation.z = angle * 0.12;
      gl.render(scene, cam);
    }
    id = requestAnimationFrame(frame);
  }
  frame(0);
  return () => {
    cancelAnimationFrame(id);
    cell.children.forEach((o) => {
      if (o instanceof T.Mesh || o instanceof T.Points) {
        o.geometry.dispose();
        o.material.dispose();
      }
    });
    gl.dispose();
  };
}
