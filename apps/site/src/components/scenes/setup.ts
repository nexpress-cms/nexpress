import {
  BufferGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  LineBasicMaterial,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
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

function keyHousing() {
  // Loft between rounded profiles. The narrow upper lip catches the studio lights.
  const profiles = [
    [4.3, 2.7, 0, 0.24],
    [4.36, 2.76, 0.08, 0.24],
    [4.04, 2.43, 0.55, 0.23],
    [3.88, 2.27, 0.63, 0.2],
  ];
  const positions: number[] = [];
  const indices: number[] = [];
  const contours = profiles.map(([width, height, z, radius]) => {
    const points = panelShape(width, height, radius).getPoints(6).slice(0, -1);
    for (const point of points) positions.push(point.x, point.y, z);
    return points;
  });
  const count = contours[0].length;
  for (let level = 0; level < profiles.length - 1; level++) {
    for (let i = 0; i < count; i++) {
      const a = level * count + i;
      const b = level * count + ((i + 1) % count);
      indices.push(a, b, a + count, b, b + count, a + count);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return new Mesh(
    geometry,
    new MeshStandardMaterial({ color: 0x0848c0, roughness: 0.28, metalness: 0.26 }),
  );
}

export function createSetup(scene: Scene) {
  const assembly = new Group();
  assembly.scale.setScalar(1.13);
  assembly.rotation.order = "ZYX";
  scene.add(assembly);
  const shade = contactLight(9.4, 3.8, 0x2e4262, 0.2);
  shade.position.set(0.2, -1.0, -3.2);
  shade.renderOrder = -5;
  scene.add(shade);

  const silver = new MeshStandardMaterial({ color: 0xbcc8d6, metalness: 0.46, roughness: 0.37 });
  const midnight = new MeshStandardMaterial({ color: 0x252e41, metalness: 0.23, roughness: 0.45 });
  const cobalt = new MeshStandardMaterial({ color: 0x195bde, metalness: 0.15, roughness: 0.32 });
  const brass = new MeshStandardMaterial({ color: 0xd6b87f, metalness: 0.4, roughness: 0.32 });
  const seam = new LineBasicMaterial({ color: 0x657791 });
  const traces = new LineBasicMaterial({ color: 0x5c7ba5 });
  const baseShape = panelShape(5.95, 3.72, 0.28);

  const base = new Group();
  base.add(solidPanel(baseShape, 0.21, 0.1, silver), rim(baseShape, seam, 0.27));
  assembly.add(base);
  const board = new Group();
  board.add(solidPanel(panelShape(5.43, 3.3, 0.19), 0.12, 0.06, midnight));
  assembly.add(board);

  const pins: Bar[] = [];
  const routes: Stroke[] = [];
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const y = -1.19 + i * 0.216;
      pins.push([sign * 2.68, y, 0.56, 0.092]);
      routes.push([sign * 2.49, y, sign * 2.23, y], [sign * 2.23, y, sign * 1.94, y * 0.79]);
    }
  }
  board.add(bars(pins, 0.03, 0.06, brass), engraving(routes, traces, 0.19));
  board.add(solidPanel(panelShape(4.47, 2.81, 0.21), 0.22, 0.07, silver));
  const well = solidPanel(panelShape(4.28, 2.62, 0.19), 0.11, 0.06, midnight);
  well.position.z = 0.24;
  board.add(well);

  const mounts = new InstancedMesh(new CylinderGeometry(0.09, 0.1, 0.055, 12), silver, 4);
  const transform = new Object3D();
  transform.rotation.x = Math.PI / 2;
  const grooves: Bar[] = [];
  let index = 0;
  for (const x of [-2.75, 2.75]) {
    for (const y of [-1.64, 1.64]) {
      transform.position.set(x, y, 0.32);
      transform.updateMatrix();
      mounts.setMatrixAt(index++, transform.matrix);
      grooves.push([x, y, 0.112, 0.027, Math.PI * 0.24]);
    }
  }
  base.add(mounts, bars(grooves, 0.35, 0.014, midnight));

  const cap = new Group();
  cap.add(keyHousing());
  const top = solidPanel(panelShape(3.88, 2.27, 0.2), 0.024, 0.022, cobalt);
  top.position.z = 0.62;
  cap.add(top);
  const enamel = new MeshBasicMaterial({ color: 0xf0f6ff });
  const legend: Bar[] = [
    [-0.47, 0.17, 0.64, 0.13, -0.62],
    [-0.47, -0.17, 0.64, 0.13, 0.62],
    [0.45, -0.36, 0.62, 0.13],
  ];
  cap.add(bars(legend, 0.67, 0.018, enamel));
  cap.add(
    engraving(
      [
        [1.18, 0.74, 1.55, 0.74],
        [1.18, 0.65, 1.53, 0.65],
      ],
      new LineBasicMaterial({ color: 0x80afff }),
      0.67,
    ),
  );
  assembly.add(cap);

  const update = (progress: number) => {
    const dock = MathUtils.smootherstep(progress, 0.08, 0.88);
    const press = Math.sin(MathUtils.smoothstep(progress, 0.76, 1) * Math.PI);
    assembly.rotation.set(-0.9 + 0.21 * dock, -0.25 + 0.41 * dock, 0.22 - 0.28 * dock, "ZYX");
    assembly.position.y = -0.18 + 0.22 * dock;
    base.position.z = -0.82 + 0.18 * dock;
    board.position.z = -0.1 - 0.16 * dock;
    cap.position.set(-0.43 * (1 - dock), 0.09 * (1 - dock), 1.42 - 1.24 * dock - 0.08 * press);
    cap.rotation.set(-0.1 * (1 - dock), 0.05 * (1 - dock), -0.08 * (1 - dock));
  };
  update(0);
  return update;
}
