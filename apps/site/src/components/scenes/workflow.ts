import {
  Color,
  Group,
  LineBasicMaterial,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  ShaderMaterial,
  ShapeGeometry,
  type Scene,
} from "three";
import {
  bars,
  contactLight,
  engraving,
  panelShape,
  rim,
  solidPanel,
  type Bar,
  type Stroke,
} from "./panels";

const sheet = panelShape(6.55, 3.5, 0.14);

function diffMarks() {
  const removed: Bar[] = [];
  const inserted: Bar[] = [];
  const rows = [1.48, 1.06, 1.81, 1.32];
  for (const [index, width] of rows.entries()) {
    const y = 0.45 - index * 0.41;
    removed.push([-2.76, y, 0.17, 0.045]);
    removed.push([-2.46 + width / 2, y, width, 0.085]);
    inserted.push([0.38, y, 0.16, 0.045], [0.38, y, 0.045, 0.16]);
    inserted.push([0.65 + width / 2, y, width + 0.19, 0.085]);
  }
  return { inserted, removed };
}

function scanningSurface() {
  return new ShaderMaterial({
    uniforms: {
      travel: { value: 0 },
      deep: { value: new Color(0x122658) },
      glass: { value: new Color(0x245fcd) },
      ribbon: { value: new Color(0x7ee8ff) },
    },
    vertexShader: `
      varying vec2 vPosition;
      void main() {
        vPosition = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      uniform vec3 deep, glass, ribbon;
      uniform float travel;
      varying vec2 vPosition;
      void main() {
        vec2 uv = vPosition / vec2(6.55, 3.5) + .5;
        float diagonal = uv.x + (1. - uv.y) * .28;
        float polished = 1. - smoothstep(.015, .32, abs(diagonal - (.25 + .35 * travel)));
        float scan = diagonal - mix(-.15, 1.45, travel);
        float laser = exp(-abs(scan) * 105.);
        float wake = exp(-abs(scan + .045) * 18.);
        vec3 outColor = mix(deep, glass, .16 + .46 * uv.y + polished * .3);
        outColor += ribbon * (laser * .8 + wake * .22);
        gl_FragColor = vec4(outColor, 1.);
        #include <colorspace_fragment>
      }
    `,
  });
}

export function createWorkflow(scene: Scene) {
  const assembly = new Group();
  assembly.rotation.order = "ZYX";
  scene.add(assembly);

  const aura = contactLight(10.5, 5.0, 0x235bbf, 0.28);
  aura.position.set(0.1, -0.7, -3.4);
  aura.renderOrder = -5;
  scene.add(aura);

  const blueprint = new LineBasicMaterial({ color: 0x4a7ac0 });
  const glint = new LineBasicMaterial({ color: 0x8bd9ff });
  const plates = [0x172d5b, 0x174dba, 0x3386e9].map((color, index) => {
    const plate = new Group();
    const resin = new MeshStandardMaterial({
      color,
      metalness: 0.25,
      roughness: 0.24,
      transparent: index < 2,
      opacity: index === 0 ? 0.76 : 0.86,
      depthWrite: index === 2,
    });
    const glass = solidPanel(sheet, 0.075, 0.045, resin);
    plate.add(glass, rim(sheet, index === 0 ? blueprint : glint, 0.124));
    assembly.add(plate);
    return plate;
  });

  // Each revision keeps its own marks so the exposed margins reveal the previous layer.
  const margin: Stroke[] = [];
  for (let i = 0; i < 27; i++) {
    const x = i * 0.21 - 2.82;
    margin.push([x, -1.58, x, -1.58 + (i % 4 === 0 ? 0.22 : 0.1)]);
  }
  for (const plate of plates.slice(0, 2)) {
    plate.add(engraving(margin, glint, 0.13));
    plate.add(rim(panelShape(6.16, 3.04, 0.09), blueprint, 0.13));
  }

  const surface = scanningSurface();
  const face = new Mesh(new ShapeGeometry(sheet, 8), surface);
  face.position.z = 0.126;
  plates[2].add(face);
  plates[2].add(rim(panelShape(6.25, 3.21, 0.08), blueprint, 0.15));
  const markings = new MeshBasicMaterial({ color: 0xb2dfff });
  const title: Bar[] = [
    [-2.77, 1.16, 0.21, 0.2],
    [-1.77, 1.16, 1.36, 0.11],
    [2.34, 1.16, 0.49, 0.055],
    [2.77, 1.16, 0.18, 0.055],
  ];
  const { inserted, removed } = diffMarks();
  plates[2].add(bars([...removed, ...title], 0.15, 0.013, markings));
  plates[2].add(bars(inserted, 0.15, 0.013, new MeshBasicMaterial({ color: 0x8af6e4 })));
  plates[2].add(
    engraving(
      [
        [-2.89, 0.86, 2.88, 0.86],
        [0, 0.64, 0, -1.16],
      ],
      glint,
      0.15,
    ),
  );

  const update = (progress: number) => {
    const spread = Math.sin(progress * Math.PI);
    const settle = MathUtils.smoothstep(progress, 0.52, 1);
    assembly.rotation.set(
      -0.98 + 0.2 * spread,
      0.1 - progress * 0.37,
      -0.26 + progress * 0.18,
      "ZYX",
    );
    assembly.position.y = -0.18 + 0.13 * spread;
    plates.forEach((plate, index) => {
      const level = index - 1;
      plate.position.set(
        level * (0.41 + spread * 0.42 - settle * 0.28),
        level * (0.08 + spread * 0.18),
        level * (0.73 + spread * 0.85 - settle * 0.42),
      );
      plate.rotation.set(level * 0.09 * spread, 0, level * (0.018 + 0.055 * spread));
    });
    surface.uniforms.travel.value = progress;
  };
  update(0);
  return update;
}
