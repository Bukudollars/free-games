import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { Scene } from "@babylonjs/core/scene";
import type { Slot } from "./encounters";
import type { ModelId } from "./monsters";

// Frame the head joint of each rig in its idle pose, including shoulders and headgear.
const framing: Record<ModelId, [number, number]> = {
  cleric: [0.065, 0.43],
  fighter: [0.028, 0.425],
  ranger: [0.06, 0.46],
  wizard: [0.06, 0.47],
  imp: [0.07, 0.61],
  brute: [0.12, 1.05],
};

export function capturePortraits(
  scene: Scene,
  canvas: HTMLCanvasElement,
  bodies: TransformNode[],
  slots: Slot[],
) {
  const engine = scene.getEngine();
  const previous = scene.activeCamera;
  const { width, height } = canvas;
  const camera = new FreeCamera("Portrait", Vector3.Zero(), scene);
  camera.mode = FreeCamera.ORTHOGRAPHIC_CAMERA;
  camera.minZ = 0.01;
  camera.layerMask = 0x10000000;
  try {
    engine.setSize(160, 160);
    scene.activeCamera = camera;
    return bodies.map((body, i) => {
      const head = body
        .getChildTransformNodes()
        .find((node) => node.name === "Head" || node.name.endsWith(":Head"));
      if (!head) return undefined;
      const [lift, size] = framing[slots[i].model];
      const radius = body.scaling.x;
      const half = (size * radius) / 2;
      camera.orthoTop = camera.orthoRight = half;
      camera.orthoBottom = camera.orthoLeft = -half;
      const meshes = body.getChildMeshes();
      const masks = meshes.map((mesh) => mesh.layerMask);
      try {
        for (const mesh of meshes) mesh.layerMask |= camera.layerMask;
        const target = head.computeWorldMatrix(true).getTranslation();
        target.y += lift * radius;
        camera.position.copyFrom(
          target.add(body.getDirection(new Vector3(0.15, 0.04, -1)).scale(2 * radius)),
        );
        camera.setTarget(target);
        scene.render(false, true);
        return canvas.toDataURL();
      } finally {
        meshes.forEach((mesh, i) => {
          mesh.layerMask = masks[i];
        });
      }
    });
  } finally {
    scene.activeCamera = previous;
    engine.setSize(width, height);
    camera.dispose();
  }
}
