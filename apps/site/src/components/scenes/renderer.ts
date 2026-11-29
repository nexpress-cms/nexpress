import {
  DirectionalLight,
  HemisphereLight,
  InstancedMesh,
  Line,
  MathUtils,
  Mesh,
  OrthographicCamera,
  Points,
  Scene,
  WebGLRenderer,
  type BufferGeometry,
  type Material,
} from "three";

type Model = (scene: Scene) => (progress: number) => void;

function releaseModel(scene: Scene) {
  const geometry = new Set<BufferGeometry>();
  const materials = new Set<Material>();
  scene.traverse((part) => {
    if (part instanceof Mesh || part instanceof Line || part instanceof Points) {
      geometry.add(part.geometry);
      for (const material of [part.material].flat()) materials.add(material);
    }
    if (part instanceof InstancedMesh) part.dispose();
  });
  for (const item of geometry) item.dispose();
  for (const item of materials) item.dispose();
}

export function mountScene(host: HTMLElement, createModel: Model) {
  const canvas = document.createElement("canvas");
  const attributes: WebGLContextAttributes = { alpha: true, antialias: true, depth: true };
  const context = canvas.getContext("webgl2", attributes);
  if (!context) return;

  const renderer = new WebGLRenderer({ canvas, context, ...attributes });
  renderer.setClearColor(0x000000, 0);
  const scene = new Scene();
  const key = new DirectionalLight(0xfffafd, 2.6);
  key.position.set(-3, 5, 7);
  const rim = new DirectionalLight(0xb1d8ff, 1.9);
  rim.position.set(5, 2, -1);
  scene.add(new HemisphereLight(0xfcfdff, 0x919baa, 1.8), key, rim);
  const camera = new OrthographicCamera(-4, 4, 3.4, -3.4, 0.1, 40);
  camera.position.z = 12;
  const pose = createModel(scene);
  host.appendChild(canvas);

  const hero = host.closest<HTMLElement>(".hero");
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let visible = false;
  let lost = false;
  let frame = 0;
  let width = 0;
  let height = 0;
  let lastProgress = -1;

  function draw() {
    frame = 0;
    if (!visible || document.hidden || lost) return;
    const bounds = host.getBoundingClientRect();
    const w = Math.round(bounds.width);
    const h = Math.round(bounds.height);
    if (!w || !h) return;

    const density = Math.min(window.devicePixelRatio || 1, 1.6);
    const resized = w !== width || h !== height || density !== renderer.getPixelRatio();
    if (resized) {
      width = w;
      height = h;
      renderer.setDrawingBufferSize(w, h, density);
      camera.right = (camera.top * w) / h;
      camera.left = -camera.right;
      camera.updateProjectionMatrix();
    }

    // The hero has a short sticky stretch. Other models travel with their own artwork.
    const region = hero?.getBoundingClientRect() ?? bounds;
    const top = region.top + window.scrollY;
    const from = Math.max(0, top - (hero ? 0 : window.innerHeight * 0.92));
    const to = hero
      ? top + region.height - h * 0.58
      : Math.max(from + h * 0.72, top + h * 0.52 - window.innerHeight * 0.22);
    const progress = motion.matches
      ? 0.35
      : MathUtils.clamp((window.scrollY - from) / Math.max(1, to - from), 0, 1);
    if (!resized && lastProgress === progress) return;
    pose(progress);
    renderer.render(scene, camera);
    lastProgress = progress;
    if (hero) host.style.setProperty("--np-scene-progress", String(progress));
    host.dataset.ready = "true";
  }

  function requestDraw() {
    if (!frame && visible && !document.hidden && !lost) frame = requestAnimationFrame(draw);
  }
  function contextLost() {
    lost = true;
    delete host.dataset.ready;
  }
  function contextRestored() {
    lost = false;
    width = 0;
    requestDraw();
  }
  // Reduced motion draws one composed pose, including after a live preference change.
  function syncMotion() {
    window.removeEventListener("scroll", requestDraw);
    if (!motion.matches) window.addEventListener("scroll", requestDraw, { passive: true });
    requestDraw();
  }
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    requestDraw();
  });
  intersection.observe(host);
  const resize = new ResizeObserver(requestDraw);
  resize.observe(host);
  if (hero) resize.observe(hero);
  window.addEventListener("resize", requestDraw);
  document.addEventListener("visibilitychange", requestDraw);
  motion.addEventListener("change", syncMotion);
  canvas.addEventListener("webglcontextlost", contextLost);
  canvas.addEventListener("webglcontextrestored", contextRestored);
  syncMotion();

  return () => {
    intersection.disconnect();
    resize.disconnect();
    cancelAnimationFrame(frame);
    motion.removeEventListener("change", syncMotion);
    window.removeEventListener("scroll", requestDraw);
    window.removeEventListener("resize", requestDraw);
    document.removeEventListener("visibilitychange", requestDraw);
    canvas.removeEventListener("webglcontextlost", contextLost);
    canvas.removeEventListener("webglcontextrestored", contextRestored);
    releaseModel(scene);
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
    delete host.dataset.ready;
    host.style.removeProperty("--np-scene-progress");
  };
}
