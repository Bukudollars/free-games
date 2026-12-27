import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import type { AbstractMesh } from "@babylonjs/core/Meshes/abstractMesh";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { CreateSphere } from "@babylonjs/core/Meshes/Builders/sphereBuilder";
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { equipBow } from "./bow";
import type { Character } from "./character";
import type { WeaponModels } from "./kaykit";

// Paladin.glb labels the body "_Sword" and the helmet "_Shield". Only hide
// geometry rigidly skinned to a dedicated equipment joint, never mixed skin.
function attachedTo(mesh: AbstractMesh, joint: string) {
  const bone = mesh.skeleton?.bones.find((b) => b.name.endsWith(`:${joint}`));
  if (!bone || mesh.numBoneInfluencers > 4) return false;
  const index = bone.getIndex();
  const indices = mesh.getVerticesData("matricesIndices");
  const weights = mesh.getVerticesData("matricesWeights");
  if (!indices || !weights?.length || weights.length !== indices.length) return false;
  for (let i = 0; i < weights.length; i += 4) {
    let bound = false;
    for (let j = i; j < i + 4; j++) {
      if (!weights[j]) continue;
      if (indices[j] !== index) return false;
      bound = true;
    }
    if (!bound) return false;
  }
  return true;
}

// Fallback props share the imported hand transforms and are built only once per rig.
export function bindWeapons(body: TransformNode, templates: WeaponModels = new Map()) {
  const scene = body.getScene();
  const nodes = body.getChildTransformNodes();
  const hand = (left: boolean) =>
    nodes.find(
      (n) =>
        n.name === (left ? "hand_l" : "hand_r") ||
        n.name.endsWith(left ? ":LeftHand" : ":RightHand"),
    );
  const bladeJoint = nodes.find((n) => n.name.endsWith(":Sword_joint"));
  const shieldJoint = nodes.find((n) => n.name.endsWith(":Shield_joint"));
  const meshes = body.getChildMeshes();
  const shieldModel = shieldJoint ? "towerShield" : "shield";
  const shield = meshes.filter((m) => attachedTo(m, "Shield_joint"));
  const sword = meshes.filter((m) => attachedTo(m, "Sword_joint"));
  const steel = new StandardMaterial("Steel", scene);
  steel.diffuseColor = Color3.FromHexString("#b5d6ee");
  const wood = new StandardMaterial("Oak", scene);
  wood.diffuseColor = Color3.FromHexString("#a87642");
  const props = new Map<string, TransformNode[]>();
  function show(key: string, left = false) {
    const joint =
      key === "shield"
        ? shieldJoint
        : key === "longsword" || key === "greatsword"
          ? bladeJoint
          : undefined;
    const parent = joint ?? hand(left);
    if (!parent) return;
    const id = left ? `left-${key}` : key;
    const existing = props.get(id);
    if (existing) {
      for (const mesh of existing) mesh.setEnabled(true);
      return;
    }
    const items: TransformNode[] = [];
    props.set(id, items);
    // Mixamo uses centimeters, the universal rigs use meters. Normalize
    // dimensions once at attachment time, including the model's root scale.
    const scale =
      1 / Vector3.TransformNormal(Vector3.Right(), parent.computeWorldMatrix(true)).length();
    const mixamo = parent.name.includes(":");
    const grip = joint ? 0 : 0.085 * scale;
    const model = key === "shield" ? shieldModel : key === "crossbow" ? "longbow" : key;
    const prop = templates.get(model)?.clone(`KayKit ${id}`, parent);
    if (prop) {
      items.push(prop);
      prop.rotationQuaternion = null;
      prop.position.set(0, grip, 0);
      // KayKit blades run along +Y. The Paladin's sword joint and the
      // universal hands use +Z, while Mixamo's right thumb points along +X.
      if (key === "shield") {
        // Both shields face +Z in the pack. Put the handle against the arm.
        if (shieldJoint) {
          prop.rotation.copyFrom(
            Vector3.RotationFromAxis(Vector3.Backward(), Vector3.Left(), Vector3.Up()),
          );
          prop.position.y += 0.13 * scale;
        } else {
          prop.rotation.x = Math.PI;
          prop.position.z -= 0.08 * scale;
        }
        prop.scaling.setAll(0.78 * scale);
      } else if (key === "longbow" || key === "crossbow") {
        // The string trails the grip (-Z). Local hand Z runs vertically on
        // the Ranger and horizontally on the Cleric in their aiming poses.
        prop.rotation.copyFrom(
          Vector3.RotationFromAxis(Vector3.Forward(), Vector3.Right(), Vector3.Up()),
        );
        prop.scaling.setAll((key === "longbow" ? 0.78 : 0.46) * scale);
        if (key === "crossbow") prop.position.y += 0.26 * scale;
      } else {
        if (mixamo && !joint) prop.rotation.z = -Math.PI / 2;
        else prop.rotation.x = Math.PI / 2;
        const sizes: Record<string, number> = {
          longsword: 0.66,
          greatsword: 0.53,
          shortsword: 0.42,
          focus: 0.62,
          quarterstaff: 0.79,
          mace: 0.59,
        };
        prop.scaling.setAll(scale * (sizes[key] ?? 1));
      }
      if (key !== "crossbow") return;
    }
    function part(width: number, height: number, depth: number, z: number, metal = false) {
      const mesh = CreateBox(key, { width, height, depth }, scene);
      mesh.parent = parent ?? null;
      mesh.position.set(0, grip, z * scale);
      mesh.scaling.setAll(scale);
      mesh.material = metal ? steel : wood;
      items.push(mesh);
    }
    if (key === "longbow") {
      const bow = equipBow(body);
      if (bow) items.push(bow);
    } else if (key === "shortsword" || key === "greatsword") {
      const length = key === "greatsword" ? 1.32 : 0.56;
      part(0.035, length * 0.11, length, length / 2, true);
      part(0.06, 0.24, 0.05, 0);
    } else if (key === "quarterstaff") part(0.06, 0.06, 1.75, 0.18);
    else if (key === "crossbow") {
      part(0.065, 0.65, 0.07, 0);
      if (!prop) {
        part(0.87, 0.045, 0.045, 0);
        items[1].position.y += 0.26 * scale;
      }
    } else if (key === "shield") part(0.1, 0.55, 0.75, 0, true);
    else if (key === "mace") {
      part(0.055, 0.055, 0.55, 0.16);
      part(0.17, 0.17, 0.18, 0.44, true);
    } else if (key === "focus") {
      const orb = CreateSphere("Focus", { diameter: 0.17, segments: 8 }, scene);
      orb.parent = parent;
      orb.position.y = 0.13;
      orb.material = steel;
      items.push(orb);
    }
  }
  return (unit: Character) => {
    const gear = unit.equipment;
    if (!gear) return;
    for (const group of props.values()) for (const mesh of group) mesh.setEnabled(false);
    for (const mesh of shield) mesh.setEnabled(!!gear.shield && !templates.has(shieldModel));
    for (const mesh of sword)
      mesh.setEnabled(gear.weaponId === "longsword" && !templates.has("longsword"));
    show(unit.attack === "bolt" ? "focus" : gear.weaponId);
    if (gear.shield && (!shield.length || templates.has(shieldModel))) show("shield", true);
    if (gear.offHandId) show(gear.offHandId, true);
  };
}
