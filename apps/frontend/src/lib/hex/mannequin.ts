import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { CreateCylinder } from "@babylonjs/core/Meshes/Builders/cylinderBuilder";
import { CreateTorus } from "@babylonjs/core/Meshes/Builders/torusBuilder";
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { ModelId } from "./monsters";

// Shell, illuminated trim, width and height in units of the UAL mannequin.
const styles = {
  fighter: ["#3475cf", "#93edff", 1.33, 1.13],
  ranger: ["#169566", "#b5ff88", 1, 1.03],
  wizard: ["#7546ce", "#efaaff", 1, 1.02],
  cleric: ["#efe3b0", "#ffb526", 1.07, 1.07],
  imp: ["#e44b26", "#ffcc48", 0.97, 0.83],
  brute: ["#a32445", "#ff6738", 1.62, 1.26],
} as const;

export function styleMannequin(root: TransformNode, model: ModelId) {
  const [shell, accent, width, height] = styles[model];
  root.scaling.x *= width;
  root.scaling.y *= height;
  root.scaling.z *= width;
  const scene = root.getScene();
  const trim = new StandardMaterial(`${model} trim`, scene);
  trim.diffuseColor = Color3.FromHexString(accent);
  trim.emissiveColor = trim.diffuseColor.scale(0.55);
  const armor = new StandardMaterial(`${model} shell`, scene);
  armor.diffuseColor = Color3.FromHexString(shell);
  for (const mesh of root.getChildMeshes()) {
    if (mesh.material) mesh.material = mesh.material.name === "M_Main" ? armor : trim;
  }
  const head = root.getChildTransformNodes().find((node) => node.name === "Head");
  if (!head) throw Error("Missing mannequin head");
  const band = (diameter: number, y: number) => {
    const ring = CreateTorus("Band", { diameter, thickness: 0.024, tessellation: 24 }, scene);
    ring.parent = head;
    ring.position.y = y;
    ring.material = trim;
  };
  const point = (x: number, y: number, length: number, base: number, angle: number) => {
    const spike = CreateCylinder(
      "Crest",
      { diameterTop: 0, diameterBottom: base, height: length, tessellation: 8 },
      scene,
    );
    spike.parent = head;
    spike.position.set(x, y, 0);
    spike.rotation.z = angle;
    spike.material = trim;
  };
  switch (model) {
    case "wizard": {
      const hat = CreateCylinder(
        "Hat",
        { diameterTop: 0.02, diameterBottom: 0.33, height: 0.39, tessellation: 10 },
        scene,
      );
      hat.parent = head;
      hat.position.y = 0.31;
      hat.material = armor;
      band(0.35, 0.12);
      break;
    }
    case "cleric":
      band(0.32, 0.27);
      break;
    case "ranger":
      point(0.08, 0.21, 0.24, 0.08, -0.42);
      break;
    case "fighter": {
      const crest = CreateBox("Helm crest", { width: 0.055, height: 0.105, depth: 0.25 }, scene);
      crest.parent = head;
      crest.position.y = 0.21;
      crest.material = trim;
      break;
    }
    case "imp":
    case "brute":
      for (const side of [-1, 1])
        point(side * 0.12, 0.17, 0.24, 0.1, -side * (model === "imp" ? 0.5 : 1));
      break;
  }
}
