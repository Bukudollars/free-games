import downtown from "../../models/Downtown.glb?url";
import mannequin from "../../models/Mannequin_F.glb?url";
import type { Slot } from "./encounters";
import { styleMannequin } from "./mannequin";
import type { ModelId } from "./monsters";
import "@babylonjs/loaders/glTF/2.0";
import { ImportMeshAsync } from "@babylonjs/core/Loading/sceneLoader";
import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial";
import { Axis } from "@babylonjs/core/Maths/math.axis";
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { Scene } from "@babylonjs/core/scene";
import { GLTFLoaderAnimationStartMode } from "@babylonjs/loaders/glTF/glTFFileLoader";
import { loadAnimations } from "../animations";
import { chooseHair } from "../hair";
import { AnimationController, animationMap } from "./animation-controller";
import type { HexGrid } from "./hex-grid";
import { loadWeaponModels, type WeaponModels } from "./kaykit";
import { bindWeapons } from "./weapon-models";

// Animation library indices identify rigs, never combatant IDs.
const rigs: Record<ModelId, { file: string; index: number }> = {
  fighter: { file: "Paladin", index: 0 },
  imp: { file: "Imp", index: 3 },
  brute: { file: "Puglin", index: 4 },
  wizard: { file: "Wizard", index: 1 },
  ranger: { file: "Scout", index: 2 },
  cleric: { file: "Suzie", index: 5 },
};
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
  const local = import.meta.env.MODE === "pages" ? undefined : await import("./local-models");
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
      const { file, index } = rigs[slots[i].model];
      const url = local?.localModel(file);
      const { meshes, animationGroups } = await load(scene, url ?? mannequin);
      if (scene.isDisposed) return;
      const root = meshes[0];
      root.setEnabled(false);
      const [bind, templates] = await Promise.all([library, weapons]);
      if (!bind || scene.isDisposed) return;
      const wizard = file === "Wizard";
      if (wizard && url) {
        const hair = chooseHair("female");
        for (const mesh of meshes)
          if (mesh.name.startsWith("Hair_")) mesh.isVisible = hair.includes(mesh.name);
      }
      const clips =
        file === "Suzie"
          ? [animationMap.Idle]
          : wizard
            ? ["Spell_Simple_Idle_Loop", animationMap.Cast]
            : file === "Scout"
              ? ["Pistol_Idle_Loop", animationMap.Shoot]
              : [
                  animationMap.Attack1,
                  animationMap.Attack2,
                  index === 0 ? "Sword_Idle" : animationMap.Idle,
                  `${animationMap.Attack1}_Rec`,
                  `${animationMap.Attack2}_Rec`,
                ];
      if (file === "Scout" || wizard)
        clips.push(
          "Sword_Idle",
          animationMap.Attack1,
          animationMap.Attack2,
          `${animationMap.Attack1}_Rec`,
          `${animationMap.Attack2}_Rec`,
        );
      if (file === "Imp" || file === "Puglin") clips.push(animationMap.Cast, animationMap.Shoot);
      if (file === "Suzie") {
        clips.push("Pistol_Idle_Loop", animationMap.Shoot);
        if (!url) clips.push(animationMap.Cast);
      }
      const play = bind(
        root,
        body.name,
        index,
        [animationMap.Walk, animationMap.Hit, animationMap.Death, ...clips],
        file === "Suzie" ? animationGroups : [],
      );
      controllers[i] = new AnimationController(
        !url && file === "Suzie"
          ? (key, progress) =>
              play(
                key === animationMap.SpellCast || key === animationMap.Blessing
                  ? animationMap.Cast
                  : key,
                progress,
              )
          : play,
      );
      for (const mesh of meshes)
        if (mesh.material instanceof PBRMaterial)
          mesh.material.directIntensity = index === 0 ? 3 : 1.55;
      if (url) root.scaling.scaleInPlace(index === 4 ? 1.68 : 1.08);
      else styleMannequin(root, slots[i].model);
      root.parent = body;
      root.rotate(Axis.Y, Math.PI);
      root.setEnabled(true);
      for (const mesh of placeholder) mesh.dispose();
      if (file !== "Imp" && file !== "Puglin") controllers[i].dress = bindWeapons(body, templates);
    }),
  ]);
  if (!scene.isDisposed)
    for (const result of results)
      if (result.status === "rejected") console.warn("Hex scene using fallback", result.reason);
  return weapons;
}
