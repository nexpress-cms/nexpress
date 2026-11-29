import { Group, MathUtils, MeshBasicMaterial, MeshStandardMaterial, type Scene } from "three";
import { bars, contactLight, panelShape, solidPanel, type Bar } from "./panels";

function finish(color: number) {
  return new MeshStandardMaterial({ color, metalness: 0.32, roughness: 0.31 });
}

export function createGateway(scene: Scene) {
  const assembly = new Group();
  const cable = new Group();
  const socket = new Group();
  const cobalt = finish(0x175bdf);
  const graphite = finish(0x253247);
  const silver = finish(0xc2cedb);
  const gold = finish(0xf5bd65);

  cable.add(solidPanel(panelShape(2.3, 2.18, 0.24), 0.62, 0.1, cobalt));
  const blade = solidPanel(panelShape(1.55, 1.38, 0.1), 0.29, 0.06, silver);
  blade.position.set(1.45, 0, 0.15);
  cable.add(blade);
  const contacts: Bar[] = [-0.43, -0.14, 0.14, 0.43].map((y) => [1.67, y, 0.72, 0.1]);
  cable.add(bars(contacts, 0.49, 0.035, gold));
  cable.add(
    bars(
      [
        [-0.61, 0, 0.08, 1.62],
        [-0.38, 0, 0.08, 1.62],
      ],
      0.72,
      0.02,
      silver,
    ),
  );

  socket.add(solidPanel(panelShape(2.85, 2.64, 0.26), 0.59, 0.1, graphite));
  const lid = solidPanel(panelShape(2.57, 2.37, 0.19), 0.13, 0.05, silver);
  lid.position.z = 0.63;
  socket.add(lid);
  const pinout: Bar[] = [-0.43, -0.14, 0.14, 0.43].map((y) => [-0.87, y, 0.92, 0.13]);
  socket.add(bars(pinout, 0.82, 0.026, graphite));
  socket.add(bars([[0.59, 0.71, 0.53, 0.1]], 0.82, 0.024, cobalt));
  const light = contactLight(9, 3.3, 0x475777, 0.17);
  light.position.set(0.1, -1.3, -2.5);
  assembly.add(cable, socket);
  scene.add(light, assembly);
  return (progress: number) => {
    const dock = MathUtils.smootherstep(progress, 0.05, 0.9);
    assembly.rotation.set(-0.48 + 0.12 * dock, -0.22 + 0.3 * dock, 0.22);
    cable.position.set(-2.35 + 1.1 * dock, 0, 0.16);
    socket.position.set(1.75 - 0.35 * dock, 0, 0);
  };
}

export function createDeploy(scene: Scene) {
  const rack = new Group();
  const shell = finish(0xc1cede);
  const navy = finish(0x25334c);
  const blue = finish(0x1c60d7);
  const signal = new MeshBasicMaterial({ color: 0x6ee6ff });
  const vent: Bar[] = Array.from({ length: 15 }, (_, n) => [-2.01 + n * 0.17, 0, 0.07, 0.59]);
  const units = [shell, shell, blue].map((material) => {
    const unit = new Group();
    unit.add(solidPanel(panelShape(5.36, 1.16, 0.19), 1.6, 0.075, material));
    unit.add(bars(vent, 1.69, 0.04, navy));
    unit.add(bars([[1.42, 0, 0.92, 0.32]], 1.69, 0.05, navy));
    unit.add(bars([[1.71, 0, 0.18, 0.09]], 1.73, 0.02, signal));
    rack.add(unit);
    return unit;
  });
  const shade = contactLight(8.3, 2.6, 0x344563, 0.22);
  shade.position.set(0, -1.93, -2.5);
  scene.add(shade, rack);
  return (progress: number) => {
    const seated = MathUtils.smootherstep(progress, 0.04, 0.92);
    rack.rotation.set(0.28 + 0.1 * seated, -0.42 + 0.16 * seated, -0.075);
    units.forEach((unit, index) => {
      const level = index - 1;
      unit.position.set(
        level * 0.36 * (1 - seated),
        level * (1.71 - 0.35 * seated),
        level * 0.3 * (1 - seated) - 0.76,
      );
    });
  };
}
