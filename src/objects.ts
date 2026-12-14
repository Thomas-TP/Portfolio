import {
  Mesh,
  MeshStandardMaterial,
  OrthographicCamera,
  Scene,
  WebGLRenderer,
  DirectionalLight,
  HemisphereLight,
  BufferGeometry,
  Float32BufferAttribute,
  Color,
  CanvasTexture,
  SRGBColorSpace,
  DoubleSide,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// Outer spiral, rolled lip and hollow interior share one continuous surface.
function ceramic() {
  const width = 352,
    rows = 96;
  const geo = new BufferGeometry(),
    points: number[] = [],
    colors: number[] = [],
    index: number[] = [];
  const pigment = new Color("#ff805a");
  const profile = (t: number) =>
    0.44 +
    0.375 * Math.sin(Math.PI * t) ** 1.05 -
    0.172 * Math.sin(2 * Math.PI * (t - 0.5)) -
    0.088 * t;
  for (let j = 0; j <= rows * 2 + 1; j++) {
    const inner = j > rows;
    const t = (inner ? 2 * rows + 1 - j : j) / rows;
    for (let i = 0; i < width; i++) {
      const a = (i * Math.PI * 2) / width;
      const groove =
        (0.5 + 0.5 * Math.cos(22 * (a - 1.05 * t + 0.12 * Math.sin(2 * Math.PI * t)))) ** 0.45;
      const r = profile(t) + 0.066 * (groove - 0.5) - (inner ? 0.034 : 0);
      points.push(Math.cos(a) * r, t * 2.12 - 1.06, Math.sin(a) * r);
      const shade =
        (0.6 + 0.4 * groove) *
        (0.72 + 0.28 * Math.min(t * 6, 1)) *
        (inner ? 0.16 + 0.65 * t ** 14 : 1);
      colors.push(pigment.r * shade, pigment.g * shade, pigment.b * shade);
      if (j) {
        const b = (j - 1) * width + i,
          c = (j - 1) * width + ((i + 1) % width);
        index.push(b, b + width, c, c, b + width, c + width);
      }
    }
  }
  // Close the foot so it stays opaque when the visitor tilts the vase.
  for (let i = 1; i < width - 1; i++) index.push(0, i, i + 1);
  geo.setAttribute("position", new Float32BufferAttribute(points, 3));
  geo.setAttribute("color", new Float32BufferAttribute(colors, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return new Mesh(
    geo,
    new MeshStandardMaterial({ vertexColors: true, roughness: 0.64, side: DoubleSide }),
  );
}
function cap() {
  const label = document.createElement("canvas");
  label.width = label.height = 512;
  const c = label.getContext("2d")!;
  const base = "#171719";
  c.fillStyle = base;
  c.fillRect(0, 0, 512, 512);
  const grain = c.getImageData(0, 0, 512, 512);
  for (let i = 0; i < grain.data.length; i += 4) {
    const noise = (Math.random() - 0.5) * 9;
    for (let channel = 0; channel < 3; channel++) grain.data[i + channel] += noise;
  }
  c.putImageData(grain, 0, 0);
  c.fillStyle = "#fff7e6";
  c.font = "bold 330px Arial";
  c.textAlign = "center";
  c.fillText("K", 256, 375);
  const map = new CanvasTexture(label);
  map.colorSpace = SRGBColorSpace;
  const side = new MeshStandardMaterial({ color: base, roughness: 0.56 });
  const face = new MeshStandardMaterial({ map, roughness: 0.53 });
  const geo = new RoundedBoxGeometry(1.61, 1.61, 0.65, 9, 0.205);
  const pos = geo.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const scale = 1 - 0.155 * pos.getZ(i);
    pos.setX(i, pos.getX(i) * scale);
    pos.setY(i, pos.getY(i) * scale);
  }
  return new Mesh(geo, [side, side, side, side, face, side]);
}
function studio(vase: boolean) {
  const scene = new Scene();
  const object = vase ? ceramic() : cap();
  const camera = new OrthographicCamera(-1.25, 1.25, 1.25, -1.25, 0.1, 25);
  camera.position.z = 6;
  scene.add(object, new HemisphereLight(0xfffaff, 0xc6a58c, 1.0));
  function light(x: number, y: number, z: number, power: number) {
    const lamp = new DirectionalLight(0xffffff, power);
    lamp.position.set(x, y, z);
    scene.add(lamp);
  }
  light(-3, 4, 3, 2.44);
  light(4, 3, -3, 2.2);
  light(-2, 1, -2, 2.8);
  if (!vase) light(1, 0, 4, 0.58);
  return { scene, object, camera };
}
function dispose(object: ReturnType<typeof studio>["object"], renderer: WebGLRenderer) {
  object.geometry.dispose();
  for (const material of new Set([object.material].flat())) {
    material.map?.dispose();
    material.dispose();
  }
  renderer.dispose();
  renderer.domElement.remove();
}

export function mountVase(holder: HTMLElement, signal: AbortSignal) {
  const renderer = new WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  const { scene, camera, object } = studio(true);
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  let yaw = 0,
    pitch = 0.144,
    frame = 0;
  let drag: { id: number; x: number; y: number } | undefined;
  const render = () => {
    frame = 0;
    object.rotation.set(pitch, yaw, 0, "XYZ");
    renderer.render(scene, camera);
  };
  const invalidate = () => {
    if (!frame) frame = requestAnimationFrame(render);
  };
  const resize = () => {
    const length = holder.clientWidth;
    if (!length) return;
    const size = Math.min(900, Math.round(length * Math.min(2, devicePixelRatio)));
    if (size !== canvas.width) renderer.setSize(size, size, false);
    invalidate();
  };
  const rotate = (x: number, y: number) => {
    yaw += x;
    pitch = Math.min(1.15, Math.max(-0.6, pitch + y));
    invalidate();
  };
  const hint = holder.parentElement!.querySelector("figcaption")!;
  const stopDrag = () => {
    drag = undefined;
    holder.classList.remove("dragging");
  };
  holder.addEventListener(
    "pointerdown",
    (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      holder.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      holder.classList.add("dragging");
    },
    { signal },
  );
  holder.addEventListener(
    "pointermove",
    (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const factor = Math.PI / holder.clientWidth;
      rotate((e.clientX - drag.x) * factor * 1.7, (e.clientY - drag.y) * factor);
      drag.x = e.clientX;
      drag.y = e.clientY;
    },
    { signal },
  );
  holder.addEventListener("lostpointercapture", stopDrag, { signal });
  holder.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "ArrowLeft") rotate(-0.4, 0);
      else if (e.key === "ArrowRight") rotate(0.4, 0);
      else if (e.key === "ArrowUp") rotate(0, -0.14);
      else if (e.key === "ArrowDown") rotate(0, 0.14);
      else if (e.key === "Home") {
        pitch = 0.144;
        yaw = 0;
        invalidate();
      } else return;
      e.preventDefault();
    },
    { signal },
  );
  const observer = new ResizeObserver(resize);
  observer.observe(holder);
  holder.append(canvas);
  holder.tabIndex = 0;
  hint.hidden = false;
  resize();
  signal.addEventListener(
    "abort",
    () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      dispose(object, renderer);
      renderer.forceContextLoss();
    },
    { once: true },
  );
}

export function mountObjects() {
  const contexts: Array<() => void> = [];
  for (const vase of [false, true]) {
    const holder = document.querySelector<HTMLElement>(vase ? ".vase" : ".key")!;
    const card = holder.closest<HTMLElement>(".card")!;
    const renderer = new WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "low-power",
    });
    const { scene, camera, object } = studio(vase);
    const canvas = renderer.domElement;
    object.scale.setScalar(vase ? 1.08 : 1);
    let x = 0,
      y = 0,
      turn = 0,
      frame = 0;
    const current = new Vector3(),
      target = new Vector3();
    const draw = () => {
      frame = 0;
      target.set(x, y, turn);
      current.lerp(target, 0.13);
      if (vase) object.rotation.set(0.144 + current.y * 0.09, current.z + current.x * 0.6, 0);
      else
        object.rotation.set(
          -0.33 + current.y * 0.23,
          -0.31 + current.x * 0.32,
          0.28 - current.x * 0.12,
          "ZXY",
        );
      renderer.render(scene, camera);
      if (current.distanceToSquared(target) > 0.00001) frame = requestAnimationFrame(draw);
    };
    const request = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };
    const size = () => {
      const n = Math.min(850, Math.ceil(holder.offsetWidth * 2));
      renderer.setSize(n, n, false);
      request();
    };
    const observer = new ResizeObserver(size);
    observer.observe(holder);
    size();
    cancelAnimationFrame(frame);
    draw();
    canvas.setAttribute("aria-hidden", "true");
    holder.append(canvas);
    const move = (e: PointerEvent) => {
      const b = card.getBoundingClientRect();
      x = ((e.clientX - b.left) / b.width) * 2 - 1;
      y = ((e.clientY - b.top) / b.height) * 2 - 1;
      request();
    };
    const leave = () => {
      x = 0;
      y = 0;
      request();
    };
    const enter = () => {
      if (vase) turn += (Math.PI * 2) / 22;
      request();
    };
    card.addEventListener("pointermove", move);
    card.addEventListener("pointerleave", leave);
    card.addEventListener("pointerenter", enter);
    contexts.push(() => {
      card.removeEventListener("pointermove", move);
      card.removeEventListener("pointerleave", leave);
      card.removeEventListener("pointerenter", enter);
      cancelAnimationFrame(frame);
      observer.disconnect();
      dispose(object, renderer);
    });
  }
  return () => contexts.forEach((clean) => clean());
}
