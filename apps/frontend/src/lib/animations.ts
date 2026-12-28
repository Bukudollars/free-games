import type { AnimationGroup } from "@babylonjs/core/Animations/animationGroup";
import { AnimatorAvatar } from "@babylonjs/core/Animations/animatorAvatar";
import { LoadAssetContainerAsync } from "@babylonjs/core/Loading/sceneLoader";
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { Scene } from "@babylonjs/core/scene";
import libraryUrl from "../animations/UAL1_Standard.glb?url";
import combatUrl from "../animations/UAL2_Standard.glb?url";

export async function loadAnimations(scene: Scene) {
  // Keep the source mannequin outside the scene. Each fighter owns its retargeted clip.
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
    ready: string,
    requestedClips: Iterable<string>,
  ) {
    const avatar = new AnimatorAvatar(name, root, false, false);
    const clips = new Map<string, AnimationGroup>();
    // Retarget only this rig's actions while it is still in its bind pose.
    for (const key of requestedClips) {
      const source = sources.get(key);
      if (!source) throw new Error(`Missing animation: ${key}`);
      const group = avatar.retargetAnimationGroup(source, {
        animationGroupName: `${name}:${key}`,
        rootNodeName: "pelvis",
        groundReferenceNodeName: "ball_l",
        fixAnimations: true,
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
