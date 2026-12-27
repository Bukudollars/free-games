import { Bone } from "@babylonjs/core/Bones/bone";
import { Skeleton } from "@babylonjs/core/Bones/skeleton";
import { NullEngine } from "@babylonjs/core/Engines/nullEngine";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { Scene } from "@babylonjs/core/scene";
import { expect, it } from "vitest";
import { CombatManager } from "../src/lib/hex/combat-manager";
import { models } from "../src/lib/hex/kaykit";
import { seededRandom } from "../src/lib/hex/test-mode";
import { bindWeapons } from "../src/lib/hex/weapon-models";
import { skirmishRules } from "./hex-fixture";

it("keeps the Paladin body and helmet visible while swapping only the joint-bound weapons", () => {
  const engine = new NullEngine();
  try {
    const scene = new Scene(engine);
    const body = new TransformNode("Fighter", scene);
    const hand = new TransformNode("mixamorig:RightHand", scene);
    hand.parent = body;
    const rig = new Skeleton("Paladin", "rig", scene);
    for (const name of ["Hips", "Head", "Sword_joint", "Shield_joint"])
      new Bone(`mixamorig:${name}`, rig);
    // Mirror the mismatched node names and skin bindings in Paladin.glb.
    function part(suffix: string, joint: number) {
      const mesh = new Mesh(`Paladin_J_Nordstrom${suffix}`, scene);
      mesh.parent = body;
      mesh.skeleton = rig;
      mesh.setVerticesData("position", [0, 0, 0]);
      mesh.setVerticesData("matricesIndices", [joint, 0, 0, 0]);
      mesh.setVerticesData("matricesWeights", [1, 0, 0, 0]);
      return mesh;
    }
    const armor = part("_Sword", 0),
      helmet = part("_Shield", 1),
      sword = part("", 2),
      shield = part("_Helmet", 3);
    const mixed = part("_SwordTrim", 2);
    mixed.setVerticesData("matricesIndices", [2, 0, 0, 0]);
    mixed.setVerticesData("matricesWeights", [0.75, 0.25, 0, 0]);
    const equip = bindWeapons(body);
    const game = new CombatManager(seededRandom(4480));
    const fighter = game.active;
    equip(fighter);
    for (const set of [2, 1, 2] as const) {
      expect(game.execute({ type: "switch", set })).not.toBeNull();
      equip(fighter);
      expect(armor.isEnabled()).toBe(true);
      expect(helmet.isEnabled()).toBe(true);
      expect(mixed.isEnabled()).toBe(true);
      expect(sword.isEnabled()).toBe(set === 1);
      expect(shield.isEnabled()).toBe(set === 1);
      expect(hand.getChildMeshes().filter((m) => m.isEnabled())).toHaveLength(set === 2 ? 2 : 0);
    }
  } finally {
    engine.dispose();
  }
});

it("attaches reusable KayKit meshes at rig scale for both sets without modifying the source meshes", () => {
  const engine = new NullEngine();
  try {
    const scene = new Scene(engine);
    const templateRoot = new TransformNode("glTF root", scene);
    templateRoot.setEnabled(false);
    const templates = new Map(
      Object.keys(models).map((key) => {
        const mesh = new Mesh(key, scene);
        mesh.parent = templateRoot;
        mesh.material = new StandardMaterial(key, scene);
        return [key, mesh] as const;
      }),
    );
    for (const [seed, primary, secondary] of [
      [4480, ["longsword", "left-shield"], ["greatsword"]],
      [1, ["quarterstaff"], []],
      [2, ["longbow"], ["shortsword", "left-shortsword"]],
      [15, ["mace", "left-shield"], ["crossbow"]],
    ] as const) {
      const game = new CombatManager(seededRandom(seed), skirmishRules());
      const actor = game.active;
      const body = new TransformNode(actor.name, scene);
      const mixamo = actor.name === "Fighter" || actor.name === "Cleric";
      body.scaling.setAll(mixamo ? 0.0108 : 1.08);
      for (const bone of mixamo
        ? ["mixamorig:RightHand", "mixamorig:LeftHand"]
        : ["hand_r", "hand_l"])
        new TransformNode(bone, scene).parent = body;
      if (actor.name === "Fighter")
        for (const bone of ["Sword_joint", "Shield_joint"])
          new TransformNode(`mixamorig:${bone}`, scene).parent = body;
      const dress = bindWeapons(body, templates);
      const parts = () => body.getChildMeshes().filter((m) => m.name.startsWith("KayKit "));
      for (const set of secondary.length ? ([1, 2, 1, 2] as const) : ([1, 1] as const)) {
        if (set !== actor.activeSet) game.execute({ type: "switch", set });
        dress(actor);
        const visible = parts().filter((m) => m.isEnabled());
        expect(visible.map((m) => m.name.slice(7)).sort()).toEqual(
          [...(set === 1 ? primary : secondary)].sort(),
        );
        for (const m of visible) {
          const scale = m.scaling.x * body.scaling.x;
          expect(scale).toBeGreaterThan(0.4);
          expect(scale).toBeLessThan(1);
          expect(m.material).toBe(templates.get(m.material?.name ?? "")?.material);
          expect(m.parent?.name).toMatch(
            m.name.includes("left-")
              ? /LeftHand|hand_l|Shield_joint/
              : /RightHand|hand_r|Sword_joint/,
          );
        }
      }
      expect(parts()).toHaveLength(primary.length + secondary.length);
    }
    for (const source of templates.values()) expect(source.isEnabled()).toBe(false);
  } finally {
    engine.dispose();
  }
});
