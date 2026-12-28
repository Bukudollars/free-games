import downtown from "../../models/Downtown.glb?url";
import mannequin from "../../models/Mannequin_F.glb?url";
import type { Slot } from "./encounters";
import { styleMannequin } from "./mannequin";
import type { ModelId } from "./monsters";
import "@babylonjs/loaders/glTF/2.0";
import { ImportMeshAsync } from "@babylonjs/core/Loading/sceneLoader";
import { Axis } from "@babylonjs/core/Maths/math.axis";
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { Scene } from "@babylonjs/core/scene";
import { GLTFLoaderAnimationStartMode } from "@babylonjs/loaders/glTF/glTFFileLoader";
import { loadAnimations } from "../animations";
import { AnimationController, animationMap } from "./animation-controller";
import type { HexGrid } from "./hex-grid";
import { loadWeaponModels, type WeaponModels } from "./kaykit";
import { bindWeapons } from "./weapon-models";

// Each role uses the same CC0 skeleton. Only retarget the clips it needs.
const stances: Record<ModelId, string> = {
  fighter: "Sword_Idle",
  wizard: "Spell_Simple_Idle_Loop",
  ranger: "Pistol_Idle_Loop",
  cleric: animationMap.Idle,
  imp: animationMap.Idle,
  brute: animationMap.Idle,
};

function clipsFor(model: ModelId) {
  const clips = new Set([
    stances[model],
    animationMap.Walk,
    animationMap.Hit,
    animationMap.Death,
    animationMap.Attack1,
    animationMap.Attack2,
    `${animationMap.Attack1}_Rec`,
    `${animationMap.Attack2}_Rec`,
  ]);
  if (model === "ranger" || model === "wizard") clips.add("Sword_Idle");
  if (model === "cleric") clips.add("Pistol_Idle_Loop");
  if (model !== "fighter" && model !== "ranger") clips.add(animationMap.Cast);
  if (model !== "fighter" && model !== "wizard") clips.add(animationMap.Shoot);
  return clips;
}

async function load(scene: Scene, url: string) {
  return ImportMeshAsync(url, scene, {
    pluginOptions: { gltf: { animationStartMode: GLTFLoaderAnimationStartMode.NONE } },
  });
}

async function terrain(scene: Scene, grid: HexGrid) {
  const { transformNodes, meshes } = await load(scene, downtown);
  if (scene.isDisposed) return;
  // Widen the road to fit the board. Keep sidewalks, bollards and facades outside play.
  const back = grid.depth / 2 + 1;
  const scale = (grid.width + 4) / 18;
  for (const node of [...transformNodes, ...meshes]) {
    if (node.parent !== meshes[0]) continue;
    if (node.name === "Street_2Lane") {
      node.scaling.x *= scale;
      node.position.x *= scale;
      node.scaling.z = back / 3;
      node.scaling.y = 0.15;
      node.position.y = 0.0225;
    } else if (node.name.startsWith("Building_")) node.position.z = back + 1.6;
    else if (node.name.startsWith("Prop_Bollard") || node.name.startsWith("Prop_Planter")) {
      node.position.z = Math.sign(node.position.z) * (back + 0.52);
      node.position.y = 0.02;
    } else if (node.name.startsWith("Decal_")) node.setEnabled(false);
  }
}
export async function loadModels(
  scene: Scene,
  grid: HexGrid,
  slots: Slot[],
  bodies: TransformNode[],
  controllers: AnimationController[],
): Promise<WeaponModels> {
  if (scene.isDisposed) return new Map();
  const weapons = loadWeaponModels(scene);
  const library = loadAnimations(scene).catch((error) => {
    if (!scene.isDisposed) console.warn("Hex animations using fallback", error);
    return undefined;
  });
  const results = await Promise.allSettled([
    terrain(scene, grid),
    ...bodies.map(async (body, i) => {
      const placeholder = body.getChildMeshes().filter((mesh) => mesh.name !== "Team");
      const { model } = slots[i];
      const { meshes } = await load(scene, mannequin);
      if (scene.isDisposed) return;
      const root = meshes[0];
      root.setEnabled(false);
      const [bind, templates] = await Promise.all([library, weapons]);
      if (!bind || scene.isDisposed) return;
      const play = bind(root, body.name, i, stances[model], clipsFor(model));
      controllers[i] = new AnimationController(play);
      styleMannequin(root, model);
      root.parent = body;
      root.rotate(Axis.Y, Math.PI);
      root.setEnabled(true);
      for (const mesh of placeholder) mesh.dispose();
      if (model !== "imp" && model !== "brute") controllers[i].dress = bindWeapons(body, templates);
    }),
  ]);
  if (!scene.isDisposed)
    for (const result of results)
      if (result.status === "rejected") console.warn("Hex scene using fallback", result.reason);
  return weapons;
}
