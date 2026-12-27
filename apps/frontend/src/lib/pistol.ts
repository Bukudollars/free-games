import { ImportMeshAsync } from "@babylonjs/core/Loading/sceneLoader";
import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial";
import { Axis, Space } from "@babylonjs/core/Maths/math.axis";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { Scene } from "@babylonjs/core/scene";
import pistolUrl from "../models/Gun_Pistol.glb?url";
export async function equipPistol(scene: Scene, body: TransformNode) {
  const { meshes } = await ImportMeshAsync(pistolUrl, scene);
  if (scene.isDisposed) return;
  const hand = body.getChildTransformNodes().find((node) => node.name === "hand_r");
  const gun = meshes.find((mesh) => mesh.name === "Gun_Pistol");
  let muzzle: TransformNode | undefined;
  if (hand && gun) {
    gun.parent = hand;
    gun.rotationQuaternion = null;
    // The pistol points along local -X. The hand points along +Y.
    gun.rotation.copyFrom(
      Vector3.RotationFromAxis(Axis.Y.negate(), Axis.Z.clone(), Axis.X.negate()),
    );
    gun.rotate(Axis.Z, 0.44, Space.LOCAL);
    gun.position.set(0.012, 0.085, 0);
    gun.scaling.setAll(1.28);
    if (gun.material instanceof PBRMaterial) gun.material.directIntensity = 2.5;
    muzzle = new TransformNode("Muzzle", scene);
    muzzle.parent = gun;
    muzzle.position.set(-0.373, 0.118, 0);
  }
  meshes[0].dispose();
  return muzzle;
}
