import { Group, MathUtils, Mesh, MeshStandardMaterial, TorusGeometry, type Scene } from "three";
import { bars, contactLight, panelShape, solidPanel } from "./panels";

function finish(color: number) {
  return new MeshStandardMaterial({ color, metalness: 0.34, roughness: 0.3 });
}

export function createOperator(scene: Scene) {
  const assembly = new Group();
  const graphite = finish(0x28384d);
  const silver = finish(0xdce6ef);
  const cobalt = finish(0x145cd8);
  const ticket = panelShape(4.55, 1.74, 0.22);
  const runs = [graphite, cobalt].map((material) => {
    const run = new Group();
    run.add(solidPanel(ticket, 0.32, 0.08, material));
    run.add(
      bars(
        [
          [0.38, 0.22, 2.55, 0.12],
          [0.08, -0.19, 1.95, 0.1],
        ],
        0.44,
        0.06,
        silver,
      ),
    );
    assembly.add(run);
    return run;
  });
  const [failed, queued] = runs;
  failed.add(
    bars(
      [
        [-1.46, 0, 0.69, 0.12, 0.78],
        [-1.46, 0, 0.69, 0.12, -0.78],
      ],
      0.45,
      0.07,
      finish(0xffaf8c),
    ),
  );
  const clock = new Mesh(new TorusGeometry(0.37, 0.055, 8, 36), silver);
  clock.position.set(-1.46, 0, 0.44);
  queued.add(
    clock,
    bars(
      [
        [-1.46, 0.08, 0.065, 0.2],
        [-1.37, -0.04, 0.21, 0.065, -0.45],
      ],
      0.45,
      0.06,
      silver,
    ),
  );
  const shadow = contactLight(7.5, 1.8, 0x364970, 0.21);
  shadow.position.set(0, -2, -2);
  scene.add(assembly, shadow);

  return (progress: number) => {
    const travel = MathUtils.smootherstep(progress, 0, 1);
    assembly.rotation.set(0.2, -0.36 + 0.12 * travel, -0.08);
    failed.position.set(-0.7, 0.79, -0.32);
    queued.position.set(0.21 + 0.83 * travel, -0.45 - 0.34 * travel, 0.49 + 0.28 * travel);
  };
}

export function createGuardian(scene: Scene) {
  const register = new Group();
  const lens = new Group();
  const silver = finish(0xd1ddeb);
  const graphite = finish(0x22364f);
  const cobalt = finish(0x155ddb);
  register.add(solidPanel(panelShape(4, 3.35, 0.27), 0.32, 0.09, graphite));
  const rows = [1.06, 0.53, 0, -0.53, -1.06];
  register.add(
    bars(
      rows.map((y) => [-1.45, y, 0.23, 0.22]),
      0.43,
      0.06,
      finish(0xffb581),
    ),
  );
  register.add(
    bars(
      rows.map((y, index) => [-0.02, y, 1.82 + (index % 2) * 0.48, 0.1]),
      0.43,
      0.05,
      silver,
    ),
  );
  lens.add(new Mesh(new TorusGeometry(0.88, 0.165, 12, 52), cobalt));
  lens.add(bars([[0.85, -0.87, 0.94, 0.21, -0.8]], 0, 0.22, cobalt));
  register.add(lens);
  const shadow = contactLight(7.2, 1.9, 0x394d72, 0.19);
  shadow.position.set(0, -2.1, -2);
  scene.add(register, shadow);

  return (progress: number) => {
    const inspect = MathUtils.smootherstep(progress, 0, 1);
    register.rotation.set(0.15, -0.38 + 0.12 * inspect, -0.08);
    lens.position.set(0.97 - 0.47 * inspect, 0.32 - 0.88 * inspect, 1.02);
  };
}
