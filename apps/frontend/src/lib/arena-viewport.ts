import type { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import type { Engine } from "@babylonjs/core/Engines/engine";

import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { battleCamera } from "./battle-camera";

// The authored shots are 14 x 8.4 at rest. Narrow screens can trim empty
// space beside the party, but must retain the entire cinematic composition.
export function frameSize(aspect: number, view = battleCamera()) {
  const { width, blend } = view;
  const overview = Math.max(aspect * 0.6, 11.8 / 14);
  const cinematic = Math.max(aspect * 0.6, 1);
  const horizontal = width * (overview + (cinematic - overview) * blend);
  // Give portrait shots a slightly higher viewpoint to keep the near edge
  // of the road below the frame without narrowing the firing line.
  const lift = view.lift + Math.min(2.5, Math.max(0, 1.25 - aspect) * 4.5) * blend;
  const inset = Math.max(5, 50 - 60 * aspect) * blend;
  return { width: horizontal, height: horizontal / aspect, lift, inset };
}

export function arenaViewport(
  canvas: HTMLCanvasElement,
  engine: Engine,
  camera: FreeCamera,
  maxWidth: number,
  redraw: () => void,
) {
  let aspect = 5 / 3;
  const focus = new Vector3();
  let shot = battleCamera();
  function frame(view: typeof shot) {
    shot = view;
    const { x, y, z, yaw } = view;
    const size = frameSize(aspect, view);
    camera.position.set(x + 16 * Math.sin(yaw), y + size.lift, z - 16 * Math.cos(yaw));
    camera.setTarget(focus.set(x, y, z));
    canvas.style.clipPath = size.inset ? `inset(${size.inset}% 0)` : "";
    camera.orthoLeft = -size.width / 2;
    camera.orthoRight = size.width / 2;
    camera.orthoTop = size.height / 2;
    camera.orthoBottom = -size.height / 2;
  }
  frame(shot);
  const observer = new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect;
    if (!width || !height) return;
    aspect = width / height;
    // Resize only the drawing buffer. CSS owns the game layout and HUD.
    const pixels = Math.min(
      maxWidth,
      Math.round(1080 * aspect),
      Math.max(1400, Math.round(width * window.devicePixelRatio)),
    );
    engine.setSize(pixels, Math.round(pixels / aspect));
    const idle = frameSize(aspect);
    canvas.parentElement?.style.setProperty("--arena-width", String(idle.width));
    canvas.parentElement?.style.setProperty("--arena-height", String(idle.height));
    frame(shot);
    redraw();
  });
  observer.observe(canvas);
  engine.onDisposeObservable.addOnce(() => observer.disconnect());
  return frame;
}
