import {
  BoxGeometry,
  BufferGeometry,
  Color,
  ExtrudeGeometry,
  Float32BufferAttribute,
  InstancedMesh,
  type LineBasicMaterial,
  LineLoop,
  LineSegments,
  Mesh,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
  Shape,
  Vector3,
  type ColorRepresentation,
  type Material,
} from "three";

export function panelShape(width: number, height: number, radius: number) {
  const x = width / 2;
  const y = height / 2;
  const shape = new Shape();
  shape.moveTo(-x + radius, -y);
  shape.lineTo(x - radius, -y);
  shape.quadraticCurveTo(x, -y, x, -y + radius);
  shape.lineTo(x, y - radius);
  shape.quadraticCurveTo(x, y, x - radius, y);
  shape.lineTo(-x + radius, y);
  shape.quadraticCurveTo(-x, y, -x, y - radius);
  shape.lineTo(-x, -y + radius);
  shape.quadraticCurveTo(-x, -y, -x + radius, -y);
  return shape;
}

export function solidPanel(shape: Shape, thickness: number, bevel: number, material: Material) {
  return new Mesh(
    new ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 6,
    }),
    material,
  );
}

export function rim(shape: Shape, material: LineBasicMaterial, z: number) {
  const path = shape.getPoints(10).map(({ x, y }) => new Vector3(x, y, z));
  return new LineLoop(new BufferGeometry().setFromPoints(path), material);
}

export type Stroke = readonly [x1: number, y1: number, x2: number, y2: number];

export function engraving(strokes: Stroke[], material: LineBasicMaterial, z: number) {
  const vertices = strokes.flatMap(([x1, y1, x2, y2]) => [x1, y1, z, x2, y2, z]);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
  return new LineSegments(geometry, material);
}

export type Bar = readonly [x: number, y: number, width: number, height: number, angle?: number];

export function bars(layout: Bar[], z: number, depth: number, material: Material) {
  const mesh = new InstancedMesh(new BoxGeometry(1, 1, 1), material, layout.length);
  const transform = new Object3D();
  layout.forEach(([x, y, width, height, angle = 0], index) => {
    transform.position.set(x, y, z);
    transform.rotation.z = angle;
    transform.scale.set(width, height, depth);
    transform.updateMatrix();
    mesh.setMatrixAt(index, transform.matrix);
  });
  return mesh;
}

// A procedural contact shadow/halo with a soft, resolution-independent edge.
export function contactLight(
  width: number,
  height: number,
  color: ColorRepresentation,
  opacity: number,
) {
  return new Mesh(
    new PlaneGeometry(width, height),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { tint: { value: new Color(color) }, strength: { value: opacity } },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }
      `,
      fragmentShader: `
        uniform vec3 tint;
        uniform float strength;
        varying vec2 vUv;
        void main() {
          vec2 position = vUv * 2. - 1.;
          float fade = 1. - smoothstep(.02, 1., dot(position, position));
          gl_FragColor = vec4(tint, strength * fade * fade);
          #include <colorspace_fragment>
        }
      `,
    }),
  );
}
