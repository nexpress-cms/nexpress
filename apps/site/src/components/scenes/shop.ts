import {
  Group,
  LatheGeometry,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  TorusGeometry,
  Vector2,
  type Scene,
} from "three";
import { bars, contactLight, panelShape, solidPanel } from "./panels";

export function createShop(scene: Scene) {
  const cups = new Group();
  const profile = [
    [0, -1.05],
    [0.82, -1.05],
    [0.94, -0.99],
    [1, -0.79],
    [1.04, 0.97],
    [1.02, 1.04],
    [0.91, 1.04],
    [0.88, 0.95],
    [0.85, -0.76],
    [0.77, -0.85],
    [0, -0.85],
  ];
  const cup = new LatheGeometry(
    profile.map(([r, y]) => new Vector2(r, y)),
    64,
  );
  const grip = new TorusGeometry(0.61, 0.15, 16, 48);
  function mug(color: number) {
    const glaze = new MeshStandardMaterial({ color, roughness: 0.22, metalness: 0.09 });
    const body = new Group();
    const handle = new Mesh(grip, glaze);
    handle.scale.x = 0.86;
    handle.position.set(1.01, 0.05, 0);
    body.add(new Mesh(cup, glaze), handle);
    cups.add(body);
    return body;
  }
  const blue = mug(0x1257bd);
  const red = mug(0xad4946);
  red.scale.setScalar(0.85);
  red.position.set(1.48, 0.4, -0.8);

  const tag = new Group();
  const paper = new MeshStandardMaterial({ color: 0xf3f5fa, roughness: 0.68 });
  const ink = new MeshStandardMaterial({ color: 0x123463, roughness: 0.5 });
  tag.add(solidPanel(panelShape(1.0, 1.18, 0.13), 0.05, 0.025, paper));
  tag.add(bars([[0, -0.06, 0.075, 0.61, -0.58]], 0.09, 0.02, ink));
  const dot = new TorusGeometry(0.084, 0.033, 8, 24);
  for (const [x, y] of [
    [-0.2, 0.13],
    [0.2, -0.25],
  ]) {
    const ring = new Mesh(dot, ink);
    ring.position.set(x, y, 0.09);
    tag.add(ring);
  }
  const loop = new Mesh(new TorusGeometry(0.23, 0.031, 8, 32), ink);
  loop.position.set(0, 0.6, 0.02);
  tag.add(loop);
  blue.add(tag);
  const shadow = contactLight(7.2, 1.3, 0x435879, 0.23);
  shadow.position.set(0.1, -1.57, -2);
  scene.add(cups, shadow);

  return (progress: number) => {
    const travel = MathUtils.smootherstep(progress, 0, 1);
    cups.rotation.set(0.33, -0.1 + 0.18 * travel, -0.04);
    blue.position.set(-1.08, -0.24 + 0.09 * travel, 0.46);
    tag.position.set(1.28, -0.4, 0.65);
    tag.rotation.set(-0.25, 0.12, -0.21 + 0.3 * travel);
  };
}
