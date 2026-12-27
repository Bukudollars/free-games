import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateTube } from "@babylonjs/core/Meshes/Builders/tubeBuilder";
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode";

export function equipBow(body: TransformNode) {
  const hand = body.getChildTransformNodes().find((node) => node.name === "hand_r");
  if (!hand) return;
  const scene = body.getScene();
  // The ranged pose points along hand-local Y. Curve the limbs back toward the wrist.
  const path = Array.from({ length: 21 }, (_, i) => {
    const t = (i - 10) / 10;
    return new Vector3(0, -0.24 * t * t, 0.74 * t);
  });
  const bow = CreateTube(
    "Longbow",
    { path, tessellation: 8, radiusFunction: (i) => 0.035 - 0.002 * Math.abs(i - 10) },
    scene,
  );
  bow.parent = hand;
  bow.position.set(0.012, 0.085, 0);
  const wood = new StandardMaterial("Golden yew", scene);
  wood.diffuseColor = Color3.FromHexString("#df973e");
  bow.material = wood;
  const string = CreateTube(
    "Bowstring",
    { path: [path[0], path[path.length - 1]], radius: 0.006, tessellation: 4 },
    scene,
  );
  string.parent = bow;
  return bow;
}
