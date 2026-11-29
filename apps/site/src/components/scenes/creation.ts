import {
  CircleGeometry,
  Group,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  TorusGeometry,
  type Scene,
} from "three";
import { bars, contactLight, panelShape, solidPanel } from "./panels";

function enamel(color: number) {
  return new MeshStandardMaterial({ color, metalness: 0.32, roughness: 0.32 });
}

export function createCreation(scene: Scene) {
  const graphite = enamel(0x192940);
  const slate = enamel(0x546b8a);
  const porcelain = enamel(0xe0eaf3);
  const cobalt = enamel(0x1554c9);
  const azure = enamel(0x71baff);
  const mint = enamel(0x9ce2cf);

  const housing = solidPanel(panelShape(3.26, 3.68, 0.18), 0.21, 0.07, graphite);
  const face = solidPanel(panelShape(3.14, 3.13, 0.085), 0.025, 0.014, porcelain);
  face.position.set(0, -0.19, 0.265);
  const chrome = bars(
    [
      [-1.36, 1.57, 0.085, 0.085],
      [-1.19, 1.57, 0.085, 0.085],
      [-1.02, 1.57, 0.085, 0.085],
      [0.23, 1.57, 1.13, 0.065],
    ],
    0.29,
    0.032,
    porcelain,
  );

  function browserPage(surface: MeshStandardMaterial) {
    const page = new Group();
    const inset = face.clone();
    inset.material = surface;
    page.add(housing.clone(), inset, chrome.clone());
    return page;
  }

  const blog = browserPage(porcelain);
  blog.add(
    bars(
      [
        [-0.4, 1.01, 1.93, 0.19],
        [-0.76, 0.73, 1.21, 0.15],
        [-0.78, -0.02, 1.17, 0.095],
        [-0.88, -0.28, 0.97, 0.06],
        [-0.82, -0.5, 1.09, 0.06],
        [-0.98, -0.72, 0.77, 0.06],
        [-0.48, -1.2, 1.77, 0.065],
        [-0.81, -1.4, 1.11, 0.065],
      ],
      0.331,
      0.035,
      graphite,
    ),
    bars([[0, 0.47, 2.75, 0.028]], 0.33, 0.03, slate),
    bars([[0.68, -0.28, 1.37, 1.12]], 0.34, 0.07, cobalt),
    bars(
      [
        [0.47, -0.38, 0.81, 0.14, 0.81],
        [0.88, -0.12, 0.54, 0.14, -0.65],
      ],
      0.406,
      0.04,
      azure,
    ),
  );

  const portfolio = browserPage(graphite);
  portfolio.add(
    bars(
      [
        [-0.55, 1.02, 1.61, 0.19],
        [1.11, 1.03, 0.46, 0.057],
        [-0.64, -1.38, 1.39, 0.06],
      ],
      0.33,
      0.04,
      porcelain,
    ),
    bars([[-0.52, -0.13, 1.71, 1.93]], 0.34, 0.07, cobalt),
    bars([[0.91, 0.42, 0.92, 0.84]], 0.34, 0.07, mint),
    bars([[0.91, -0.59, 0.92, 0.94]], 0.34, 0.07, azure),
    bars(
      [
        [0.78, 0.4, 0.14, 0.53],
        [1.02, 0.32, 0.19, 0.37],
        [0.91, -0.6, 0.7, 0.14, 0.67],
      ],
      0.43,
      0.12,
      graphite,
    ),
  );
  const sculpture = new Mesh(new TorusGeometry(0.52, 0.14, 12, 40), porcelain);
  sculpture.position.set(-0.52, -0.12, 0.58);
  portfolio.add(sculpture);

  const community = browserPage(cobalt);
  const threads = [0.27, -0.36, -0.99];
  community.add(
    bars(
      [
        [-0.51, 0.99, 1.71, 0.17],
        ...threads.map((y, i): [number, number, number, number] => [
          -0.14 - 0.12 * i,
          y + 0.08,
          1.52 - 0.24 * i,
          0.097,
        ]),
      ],
      0.332,
      0.039,
      porcelain,
    ),
    bars(
      threads.flatMap((y) => [
        [-0.44, y - 0.12, 0.92, 0.055] as const,
        [1.13, y + 0.08, 0.31, 0.11] as const,
        [0, y - 0.34, 2.7, 0.023] as const,
      ]),
      0.333,
      0.037,
      azure,
    ),
  );
  const avatar = new CircleGeometry(0.175, 20);
  for (const [index, y] of threads.entries()) {
    const disc = new Mesh(avatar, index === 1 ? mint : porcelain);
    disc.position.set(-1.2, y, 0.343);
    community.add(disc);
  }

  const previews = new Group();
  previews.add(blog, portfolio, community);
  const shadow = contactLight(9.2, 1.55, 0x324a73, 0.2);
  shadow.position.set(0, -2.22, -2);
  scene.add(previews, shadow);

  return (progress: number) => {
    const spread = MathUtils.smootherstep(progress, 0.05, 0.93);
    const lift = Math.sin(spread * Math.PI);
    previews.rotation.set(0.17 - 0.09 * spread, -0.16 + 0.19 * spread, -0.04);
    blog.position.set(-2.38 - 0.93 * spread, 0.83 - 0.56 * spread, -0.48);
    blog.rotation.set(-0.07, 0.34 - 0.13 * spread, 0.14 - 0.1 * spread);
    portfolio.position.set(0, -0.47 + 0.3 * lift, 0.72 + 0.3 * lift);
    portfolio.rotation.set(-0.05 + 0.08 * lift, -0.25 + 0.35 * spread, -0.015);
    sculpture.rotation.set(0.45 + 0.29 * spread, -0.5 - 0.27 * spread, 0.2);
    community.position.set(2.48 + 0.83 * spread, 0.37 + 0.26 * spread, -0.2);
    community.rotation.set(0.055, -0.34 + 0.12 * spread, -0.16 + 0.11 * spread);
  };
}
