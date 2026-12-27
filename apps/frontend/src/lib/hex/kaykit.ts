import { ImportMeshAsync } from "@babylonjs/core/Loading/sceneLoader";
import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import type { Scene } from "@babylonjs/core/scene";

// KayKit Fantasy Weapons Bits 1.0 FREE, Kay Lousberg (CC0). Keep glTF
// dependencies in Vite's asset graph so hashed production URLs resolve too.
const files = import.meta.glob<string>(
  "../../../assets/KayKit_FantasyWeaponsBits_1.0_FREE/Assets/gltf/{sword_A,sword_B,sword_E,shield_A,shield_B,staff_A,hammer_C,bow_A_withString,arrow_A,weapons_bits_texture}.{gltf,bin,png}",
  { query: "?url&no-inline", import: "default", eager: true },
);
const urls = new Map(
  Object.entries(files).map(([path, url]) => [path.slice(path.lastIndexOf("/") + 1), url]),
);
export const models = {
  longsword: "sword_A",
  greatsword: "sword_E",
  shortsword: "sword_B",
  quarterstaff: "staff_A",
  mace: "hammer_C",
  shield: "shield_A",
  towerShield: "shield_B",
  longbow: "bow_A_withString",
  arrow: "arrow_A",
} as const;
export type WeaponModels = Map<string, AbstractMesh>;

export async function loadWeaponModels(
  scene: Scene,
  keys: (keyof typeof models)[] = Object.keys(models) as (keyof typeof models)[],
) {
  const templates: WeaponModels = new Map();
  await Promise.all(
    keys.map(async (key) => {
      const model = models[key];
      const url = urls.get(`${model}.gltf`);
      if (!url) return;
      try {
        const { meshes } = await ImportMeshAsync(url, scene, {
          pluginExtension: ".gltf",
          pluginOptions: {
            gltf: {
              preprocessUrlAsync: async (path, root) => {
                const name = path.slice(root?.length ?? 0);
                const resource = urls.get(name);
                if (!resource) throw Error(`Missing weapon dependency: ${name}`);
                return resource;
              },
            },
          },
        });
        if (scene.isDisposed) return;
        meshes[0].setEnabled(false);
        // These single-mesh files are authored at the grip. Clone below the
        // glTF conversion root because the character already supplies that transform.
        const source = meshes.find((m) => m.name === model && m.getTotalVertices() > 0);
        if (!source) return;
        if (source.material instanceof PBRMaterial) source.material.directIntensity = 2;
        templates.set(key, source);
      } catch (error) {
        if (!scene.isDisposed) console.warn(`Using fallback for ${model}`, error);
      }
    }),
  );
  return templates;
}
