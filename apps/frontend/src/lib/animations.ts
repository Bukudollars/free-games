import type { AnimationGroup } from "@babylonjs/core/Animations/animationGroup";
import { AnimatorAvatar } from "@babylonjs/core/Animations/animatorAvatar";
import { LoadAssetContainerAsync } from "@babylonjs/core/Loading/sceneLoader";
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { Scene } from "@babylonjs/core/scene";
import libraryUrl from "../animations/UAL1_Standard.glb?url";
import combatUrl from "../animations/UAL2_Standard.glb?url";
import { attacks } from "./action";

// Paladin uses a Mixamo skeleton with a separate joint for each weapon.
const paladinBones = new Map(
  Object.entries({
    pelvis: "mixamorig:Hips",
    spine_01: "mixamorig:Spine",
    spine_02: "mixamorig:Spine1",
    spine_03: "mixamorig:Spine2",
    neck_01: "mixamorig:Neck",
    Head: "mixamorig:Head",
  }),
);
for (const [side, prefix] of [
  ["l", "Left"],
  ["r", "Right"],
] as const) {
  for (const [bone, target] of Object.entries({
    clavicle: "Shoulder",
    upperarm: "Arm",
    lowerarm: "ForeArm",
    hand: "Hand",
    thigh: "UpLeg",
    calf: "Leg",
    foot: "Foot",
    ball: "ToeBase",
  })) {
    paladinBones.set(`${bone}_${side}`, `mixamorig:${prefix}${target}`);
  }
}

export async function loadAnimations(scene: Scene) {
  // Keep the source mannequin outside the arena. Each fighter owns its retargeted clip.
  const libraries = await Promise.all(
    [libraryUrl, combatUrl].map(async (url) => {
      const library = await LoadAssetContainerAsync(url, scene);
      if (scene.isDisposed) library.dispose();
      else scene.onDisposeObservable.addOnce(() => library.dispose());
      return library;
    }),
  );
  if (scene.isDisposed) return;
  const sources = new Map(
    libraries.flatMap((library) =>
      library.animationGroups.map((group) => [group.name, group] as const),
    ),
  );
  return function bind(
    root: TransformNode,
    name: string,
    index: number,
    requestedClips?: string[],
    embedded: AnimationGroup[] = [],
  ) {
    const avatar = new AnimatorAvatar(name, root, false, false);
    const ready =
      index === 0
        ? "Sword_Idle"
        : index === 1
          ? "Spell_Simple_Idle_Loop"
          : index === 2
            ? "Pistol_Idle_Loop"
            : "Idle_Loop";
    const clips = new Map(embedded.map((group) => [group.name, group]));
    const hips = root.getChildTransformNodes().find((node) => node.name.endsWith(":Hips"));
    const bones = hips
      ? new Map(
          Array.from(paladinBones, ([source, target]) => [
            source,
            target.replace("mixamorig:", hips.name.slice(0, -4)),
          ]),
        )
      : undefined;
    // Retarget only this rig's actions while it is still in its bind pose.
    const attack = attacks[index];
    const keys = requestedClips ?? [
      ready,
      attack.clip,
      ...(attack.recovery ? [`${attack.clip}_Rec`] : []),
      ...(attack.reach ? ["Jog_Fwd_Loop"] : []),
      "Death01",
      "Hit_Chest",
      "Dance_Loop",
      ...(index < 3 ? ["Consume", "Hit_Knockback"] : []),
    ];
    for (const key of keys) {
      const source = sources.get(key);
      if (!source) throw new Error(`Missing animation: ${key}`);
      const group = avatar.retargetAnimationGroup(source, {
        animationGroupName: `${name}:${key}`,
        rootNodeName: "pelvis",
        groundReferenceNodeName: "ball_l",
        fixAnimations: true,
        ...(bones ? { mapNodeNames: bones, checkHierarchy: false } : {}),
      });
      if (!group.targetedAnimations.length) throw new Error(`No matching bones for ${name}`);
      clips.set(key, group);
    }
    let current: AnimationGroup | undefined;
    function play(key = ready, progress?: number) {
      const group = clips.get(key);
      if (!group) return;
      if (current !== group) {
        current?.stop();
        current = group;
        group.start(true);
        if (progress === undefined)
          group.goToFrame(group.from + ((index * 0.37) % 1) * (group.to - group.from));
        else group.pause();
      }
      // Sample one-shot clips from the same clock as movement and damage.
      if (progress !== undefined)
        group.goToFrame(group.from + Math.min(1, Math.max(0, progress)) * (group.to - group.from));
    }
    play();
    return play;
  };
}
export type PlayAnimation = ReturnType<NonNullable<Awaited<ReturnType<typeof loadAnimations>>>>;
