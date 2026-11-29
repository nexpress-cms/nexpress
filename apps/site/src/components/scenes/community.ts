import {
  Group,
  LineBasicMaterial,
  MathUtils,
  MeshStandardMaterial,
  Shape,
  type Scene,
} from "three";
import { bars, contactLight, rim, solidPanel } from "./panels";

function commentShape() {
  const shape = new Shape();
  shape.moveTo(-1.98, -0.72);
  shape.lineTo(-1.98, 0.67);
  shape.quadraticCurveTo(-1.98, 1, -1.65, 1);
  shape.lineTo(1.65, 1);
  shape.quadraticCurveTo(1.98, 1, 1.98, 0.67);
  shape.lineTo(1.98, -0.66);
  shape.quadraticCurveTo(1.98, -0.96, 1.66, -0.96);
  shape.lineTo(-0.8, -0.96);
  shape.lineTo(-1.45, -1.44);
  shape.lineTo(-1.45, -0.96);
  shape.lineTo(-1.67, -0.96);
  shape.quadraticCurveTo(-1.98, -0.96, -1.98, -0.72);
  return shape;
}

export function createCommunity(scene: Scene) {
  const group = new Group();
  const conversation = commentShape();
  const silver = new MeshStandardMaterial({ color: 0xd9e3f0, metalness: 0.42, roughness: 0.29 });
  const graphite = new MeshStandardMaterial({ color: 0x293b54, metalness: 0.4, roughness: 0.34 });
  const cobalt = new MeshStandardMaterial({ color: 0x084ede, metalness: 0.32, roughness: 0.23 });
  const edge = new LineBasicMaterial({ color: 0x91bbff });
  const messages = [graphite, silver, cobalt].map((material, index) => {
    const message = new Group();
    message.add(solidPanel(conversation, 0.23, 0.065, material));
    message.add(rim(conversation, edge, 0.292));
    message.add(
      bars(
        [
          [-1.41, 0.28, 0.33, 0.33],
          [-0.12, 0.28, 1.73, 0.11],
          [-0.39, -0.18, 1.19, 0.1],
        ],
        0.32,
        0.044,
        index === 1 ? graphite : silver,
      ),
    );
    group.add(message);
    return message;
  });

  const shield = new Shape();
  shield.moveTo(0, 1.06);
  shield.quadraticCurveTo(0.45, 0.8, 0.91, 0.76);
  shield.lineTo(0.9, 0.02);
  shield.quadraticCurveTo(0.9, -0.64, 0, -1.12);
  shield.quadraticCurveTo(-0.9, -0.64, -0.9, 0.02);
  shield.lineTo(-0.91, 0.76);
  shield.quadraticCurveTo(-0.45, 0.8, 0, 1.06);
  const badge = new Group();
  badge.add(solidPanel(shield, 0.31, 0.065, graphite), rim(shield, edge, 0.377));
  badge.add(
    bars(
      [
        [-0.24, -0.02, 0.46, 0.14, -0.76],
        [0.15, 0.1, 0.84, 0.14, 0.8],
      ],
      0.42,
      0.065,
      silver,
    ),
  );
  group.add(badge);
  const shadow = contactLight(7.5, 1.9, 0x344b76, 0.22);
  shadow.position.set(0, -2.18, -3);
  scene.add(group, shadow);

  return (progress: number) => {
    const gather = MathUtils.smootherstep(progress, 0.05, 0.85);
    const lift = Math.sin(Math.PI * gather);
    group.rotation.set(0.24 - 0.12 * gather, -0.38 + 0.19 * gather, -0.09);
    messages.forEach((message, index) => {
      const layer = index - 1;
      message.position.set(
        layer * (0.91 - 0.4 * gather) - 0.25,
        -layer * (0.98 - 0.34 * gather) + 0.12,
        layer * (0.43 + 0.21 * lift),
      );
      message.rotation.z = layer * (0.14 - 0.08 * gather);
    });
    badge.position.set(2.06 - 0.12 * gather, -1.13 + 0.28 * gather, 1.03 + 0.64 * lift);
    badge.rotation.set(-0.1, 0.28 - 0.42 * gather, -0.12 + 0.13 * gather);
  };
}
