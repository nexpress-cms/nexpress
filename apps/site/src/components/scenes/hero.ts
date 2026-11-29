import {
  BufferGeometry,
  Color,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  LineBasicMaterial,
  LineSegments,
  MathUtils,
  Mesh,
  PlaneGeometry,
  Shape,
  ShaderMaterial,
  Vector2,
  type Scene,
} from "three";

type Point = readonly [number, number];

// The three paths use the 64-unit coordinate system of the Admin mark.
const foot: Point[] = [
  [0, 24],
  [24, 48],
  [24, 64],
  [0, 64],
];
const beam: Point[] = [
  [0, 0],
  [18, 0],
  [64, 46],
  [64, 64],
  [46, 64],
  [0, 18],
];
const notch: Point[] = [
  [28, 0],
  [64, 0],
  [64, 36],
  [52, 24],
  [52, 12],
  [40, 12],
];

function cut(points: Point[], depth: number) {
  const outline = new Shape(points.map(([x, y]) => new Vector2((x - 32) / 15, (32 - y) / 15)));
  outline.closePath();
  return new ExtrudeGeometry(outline, {
    depth,
    bevelEnabled: true,
    bevelSize: 0.038,
    bevelThickness: 0.035,
    bevelSegments: 3,
    curveSegments: 1,
  });
}

const studioVertex = `
  varying vec3 vNormal;
  varying vec3 vPosition;
  void main() {
    vNormal = normalMatrix * normal;
    vPosition = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Analytic strip lights keep the studio reflections sharp at every pixel density.
function enamel(base: string, highlight: string, polished: number) {
  return new ShaderMaterial({
    uniforms: {
      uBase: { value: new Color(base) },
      uHighlight: { value: new Color(highlight) },
      uPolished: { value: polished },
    },
    vertexShader: studioVertex,
    fragmentShader: `
      uniform vec3 uBase;
      uniform vec3 uHighlight;
      uniform float uPolished;
      varying vec3 vNormal;
      varying vec3 vPosition;
      void main() {
        vec3 n = normalize(vNormal);
        vec3 r = reflect(vec3(0.0, 0.0, -1.0), n);
        float key = clamp(dot(n, normalize(vec3(-0.48, 0.76, 0.66))), 0.0, 1.0);
        float edge = pow(1.0 - max(n.z, 0.0), 3.0);
        float strip = r.x * 0.48 + r.y * 0.26 + vPosition.x * 0.105 + vPosition.y * 0.11;
        float broad = exp(-8.0 * (strip + 0.31) * (strip + 0.31));
        float glint = exp(-118.0 * (strip + 0.32) * (strip + 0.32));
        float grain = fract(sin(dot(floor(vPosition.xy * vec2(95.0, 920.0)), vec2(13.7, 57.3))) * 4389.7);
        vec3 color = uBase * (0.52 + 0.65 * key);
        color += uHighlight * (0.038 + broad * 0.16 + glint * uPolished + edge * 0.42);
        color *= 0.985 + grain * 0.03;
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

function strokes(segments: number[], color: string, opacity: number) {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(segments, 3));
  return new LineSegments(
    geometry,
    new LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }),
  );
}

const compassArcs = [
  [0.14, 1.13],
  [2.12, 3.66],
] as const;

function compassLight() {
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: {
      uHead: { value: 0 },
      uIntensity: { value: 0 },
      uCobalt: { value: new Color("#0953fa") },
      uCyan: { value: new Color("#05ceff") },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uHead;
      uniform float uIntensity;
      uniform vec3 uCobalt;
      uniform vec3 uCyan;
      void main() {
        float behind = uHead - vUv.x;
        float tail = smoothstep(-0.027, 0.001, behind) * (1.0 - smoothstep(0.0, 0.51, behind));
        float crossSection = (vUv.y - 0.49) * 2.0;
        float core = exp(-74.0 * crossSection * crossSection);
        float glow = exp(-5.0 * crossSection * crossSection);
        float echoOffset = crossSection + 0.57;
        float echo = exp(-140.0 * echoOffset * echoOffset) * smoothstep(0.02, 0.15, behind);
        float leading = 1.0 - smoothstep(0.0, 0.35, abs(behind));
        vec3 color = mix(uCobalt, uCyan, leading * 0.86);
        gl_FragColor = vec4(color, uIntensity * tail * (0.68 * core + 0.27 * glow + 0.40 * echo));
        #include <colorspace_fragment>
      }
    `,
  });
  const light = new Group();
  for (const [start, end] of compassArcs) {
    const ribbon = new PlaneGeometry(1, 1, 64, 1);
    const { position, uv } = ribbon.attributes;
    for (let i = 0; i < position.count; i++) {
      const u = uv.getX(i);
      const r = 3.05 + (uv.getY(i) - 0.5) * 0.19;
      const angle = start + u * (end - start);
      position.setXYZ(i, r * Math.cos(angle), r * Math.sin(angle), 0.12 + 0.17 * u);
    }
    light.add(new Mesh(ribbon, material));
  }
  return { light, uniforms: material.uniforms };
}

function draftingPlane() {
  const plane = new Group();
  const grid = new Mesh(
    new PlaneGeometry(8.8, 6.35),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uInk: { value: new Color("#8292aa") } },
      vertexShader: `
        varying vec2 vGrid;
        void main() {
          vGrid = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vGrid;
        uniform vec3 uInk;
        void main() {
          vec2 p = vGrid / 0.39;
          vec2 distanceToLine = abs(fract(p + 0.5) - 0.5) / max(fwidth(p), vec2(0.0001));
          float grid = 1.0 - smoothstep(0.15, 0.82, min(distanceToLine.x, distanceToLine.y));
          float fade = 1.0 - smoothstep(0.41, 1.0, length(vGrid / vec2(4.4, 3.2)));
          gl_FragColor = vec4(uInk, grid * fade * 0.32);
          #include <colorspace_fragment>
        }
      `,
    }),
  );
  plane.add(grid);

  const ruler: number[] = [];
  const segment = (x: number, y: number, endX: number, endY: number) => {
    ruler.push(x, y, 0.012, endX, endY, 0.012);
  };
  // Datum crosses and two open compass arcs leave the silhouette unobstructed.
  for (const x of [-2.65, 0, 2.65]) {
    for (const y of [-2.35, 2.35]) {
      segment(x - 0.065, y, x + 0.065, y);
      segment(x, y - 0.065, x, y + 0.065);
    }
  }
  for (const [start, end] of compassArcs) {
    for (let i = 0; i < 54; i++) {
      const a = start + ((end - start) * i) / 54;
      const b = start + ((end - start) * (i + 1)) / 54;
      segment(3.05 * Math.cos(a), 3.05 * Math.sin(a), 3.05 * Math.cos(b), 3.05 * Math.sin(b));
    }
  }
  const scaleY = -2.57;
  segment(-2.6, scaleY, 2.6, scaleY);
  for (let tick = 0; tick <= 40; tick++) {
    const x = -2.6 + tick * 0.13;
    segment(x, scaleY, x, scaleY + (tick % 5 === 0 ? 0.095 : 0.045));
  }
  const guides = strokes(ruler, "#7991ae", 0.43);
  plane.add(guides);
  plane.position.z = -6;
  return plane;
}

function contactShadow() {
  const shadow = new Mesh(
    new PlaneGeometry(6.9, 1.55),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uInk: { value: new Color("#3f4c69") } },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform vec3 uInk;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float shade = exp(-dot(p * vec2(1.7, 2.65), p * vec2(1.7, 2.65)));
          gl_FragColor = vec4(uInk, shade * 0.28 * (1.0 - smoothstep(0.82, 1.0, length(p))));
          #include <colorspace_fragment>
        }
      `,
    }),
  );
  shadow.position.set(0.28, -2.16, -5);
  shadow.rotation.z = -0.095;
  return shadow;
}

function glassFilm() {
  const panel = new Group();
  const width = 1.2;
  const height = 0.66;
  const face = new Mesh(
    new PlaneGeometry(width, height),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      uniforms: {
        uGlass: { value: new Color("#97bff8") },
        uShine: { value: new Color("#f8fcff") },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform vec3 uGlass;
        uniform vec3 uShine;
        void main() {
          vec2 p = abs(vUv - 0.5) * vec2(1.2, 0.66) - vec2(0.55, 0.28);
          float distanceToEdge = length(max(p, vec2(0.0))) + min(max(p.x, p.y), 0.0) - 0.05;
          float aa = max(fwidth(distanceToEdge), 0.0001);
          float inside = 1.0 - smoothstep(-aa, aa, distanceToEdge);
          float border = smoothstep(-0.018 - aa, -0.01 + aa, distanceToEdge);
          float gradient = clamp(vUv.y * 0.65 + vUv.x * 0.2, 0.0, 1.0);
          vec3 color = mix(uGlass, uShine, gradient * 0.68 + border * 0.3);
          gl_FragColor = vec4(color, inside * (0.30 + gradient * 0.23 + border * 0.41));
          #include <colorspace_fragment>
        }
      `,
    }),
  );
  panel.add(face);
  const etching: number[] = [];
  for (const [row, length] of [
    [0.135, 0.7],
    [0.018, 0.52],
    [-0.1, 0.29],
  ]) {
    etching.push(-0.42, row, 0.006, -0.42 + length, row, 0.006);
  }
  const marks = strokes(etching, "#edf7ff", 0.82);
  panel.add(marks);
  return panel;
}

export function createHero(scene: Scene): (progress: number) => void {
  const drafting = draftingPlane();
  const compass = compassLight();
  drafting.add(compass.light);
  const shadow = contactShadow();
  const assembly = new Group();
  const lower = new Mesh(cut(foot, 0.63), enamel("#141923", "#9daebe", 0.15));
  const diagonal = new Mesh(cut(beam, 0.73), enamel("#161c26", "#a0afc2", 0.3));
  const crown = new Mesh(cut(notch, 0.79), enamel("#0047ef", "#379dff", 0.82));
  const insert = new Mesh(cut(notch, 0.042), enamel("#20a9ff", "#99ffff", 0.45));
  crown.add(insert);
  insert.position.z = -0.09;

  const films = [glassFilm(), glassFilm(), glassFilm()];
  assembly.add(lower, diagonal, crown);
  scene.add(drafting, shadow, assembly, ...films);

  const pose = (progress: number) => {
    const orbit = MathUtils.smoothstep(progress, 0.0, 0.92);
    const spread = Math.sin(Math.PI * orbit);
    const settle = MathUtils.smoothstep(progress, 0.57, 1.0);
    compass.uniforms.uHead.value = 1.28 * MathUtils.smoothstep(progress, 0.12, 0.89);
    compass.uniforms.uIntensity.value = MathUtils.smoothstep(spread, 0.22, 0.94);
    compass.light.visible = compass.uniforms.uIntensity.value > 0;
    assembly.rotation.set(
      0.24 + 0.23 * spread,
      -0.47 - 0.48 * orbit + 0.26 * settle,
      -0.035 + 0.11 * spread,
    );
    assembly.position.set(0.14 + 0.16 * spread, 0.15 + 0.06 * spread, 0);

    lower.position.set(-1.6 * spread, -0.34 * spread, -0.4 - 0.36 * spread);
    diagonal.position.set(0.11 * spread, -0.035 * spread, -0.26 + 0.39 * spread);
    crown.position.set(1.23 * spread, 0.48 * spread, -0.15 + 0.5 * spread);
    diagonal.rotation.z = 0.04 * spread;
    crown.rotation.z = -0.1 * spread;
    insert.position.z = -0.09 - 0.27 * spread;

    films.forEach((panel, index) => {
      panel.position.set(
        0.05 + 0.49 * index + spread * (index - 1) * 0.36,
        -0.9 + 0.39 * index + spread * (index - 1) * 0.15,
        3.6 - 0.4 * index + spread * (0.52 - 0.14 * index),
      );
      panel.rotation.set(0.15 + 0.12 * spread, -0.6 - 0.28 * spread, -0.085 + 0.09 * spread);
      panel.scale.setScalar(1.12);
    });
    drafting.rotation.set(0.09 + 0.11 * orbit, -0.16 + 0.19 * orbit, 0.018 - 0.07 * orbit);
    shadow.scale.set(1.0 + 0.17 * spread, 1.0 + 0.34 * spread, 1);
  };
  pose(0);
  return pose;
}
