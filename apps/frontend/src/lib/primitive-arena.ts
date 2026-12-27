import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { Engine } from "@babylonjs/core/Engines/engine";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { Scene } from "@babylonjs/core/scene";
import { type ArenaView, seededRandom, type TestOptions } from "./arena-mode";
import { arenaViewport } from "./arena-viewport";
import { type Combat, fighters } from "./combat";

export function createArena(
  canvas: HTMLCanvasElement,
  initial: Combat,
  options: TestOptions,
): ArenaView {
  canvas.width = 320;
  canvas.height = 192;
  const engine = options.simulation
    ? new NullEngine({
        renderWidth: 320,
        renderHeight: 192,
        textureSize: 16,
        deterministicLockstep: true,
        lockstepMaxSteps: 1,
      })
    : new Engine(canvas, false, { antialias: false, stencil: false, preserveDrawingBuffer: true });
  engine.setSize(320, 192);
  const scene = new Scene(engine);
  scene.shadowsEnabled = false;
  scene.particlesEnabled = false;
  scene.fogEnabled = false;
  scene.postProcessesEnabled = false;
  scene.renderTargetsEnabled = false;
  scene.texturesEnabled = false;
  scene.animationsEnabled = false;
  scene.lightsEnabled = false;
  const camera = new FreeCamera("overview", new Vector3(0, 13, -16), scene);
  camera.mode = 1;
  let rendering = false;
  arenaViewport(canvas, engine, camera, 320, () => {
    if (rendering && !options.simulation) scene.render();
  });
  function box(
    name: string,
    color: string,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
  ) {
    const mesh = CreateBox(name, { width, height, depth }, scene);
    mesh.position.set(x, y, z);
    const mat = new StandardMaterial(name, scene);
    mat.disableLighting = true;
    mat.emissiveColor = Color3.FromHexString(color);
    mesh.material = mat;
    mesh.isPickable = false;
    return mesh;
  }
  const random = seededRandom(options.seed);
  box("road", "#303748", 0, -0.1, 0, 26, 0.2, 7.08);
  for (const side of [-1, 1]) box("sidewalk", "#657188", 0, 0, side * 8.54, 26, 0.3, 10);
  for (let i = -4; i <= 4; i++) {
    const height = 7 + random() * 3;
    box(
      "building",
      random() < 0.5 ? "#445273" : "#384565",
      i * 3,
      height / 2,
      6.3,
      2.94,
      height,
      2,
    );
  }
  const units = fighters.map((f) => box(f.name, f.color, f.x, 1, f.z, 0.95, 2, 0.95));
  const marker = box("turn", "#ffcb68", 0, 0.02, 0, 1.65, 0.04, 1.65);
  // Static frames only. Preserve the last framebuffer between turns.
  function settle(state: Combat) {
    for (const [i, unit] of units.entries()) unit.setEnabled(state.hp[i] > 0);
    marker.setEnabled(!state.result);
    const active = fighters[state.actor];
    marker.position.set(active.x, 0.02, active.z);
    if (!options.simulation) scene.render();
  }
  const ready = scene.whenReadyAsync().then(() => {
    if (!scene.isDisposed) {
      rendering = true;
      settle(initial);
    }
  });
  return { ready, settle, reset: settle, animate() {}, dispose: () => engine.dispose() };
}
