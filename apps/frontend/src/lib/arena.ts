import { ImportMeshAsync } from "@babylonjs/core/Loading/sceneLoader";
import { type Action, strikeFrame } from "./action";
import "@babylonjs/loaders/glTF/2.0";
import "@babylonjs/loaders/glTF/glTFFileLoader";
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { Engine } from "@babylonjs/core/Engines/engine";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Axis, Space } from "@babylonjs/core/Maths/math.axis";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { CreateCylinder } from "@babylonjs/core/Meshes/Builders/cylinderBuilder";
import { CreateSphere } from "@babylonjs/core/Meshes/Builders/sphereBuilder";
import { CreateTorus } from "@babylonjs/core/Meshes/Builders/torusBuilder";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { Scene } from "@babylonjs/core/scene";
import propsUrl from "../models/FantasyProps.glb?url";
import impUrl from "../models/Imp.glb?url";
import knightUrl from "../models/Knight.glb?url";
import mageUrl from "../models/Mage.glb?url";
import bruteUrl from "../models/Puglin.glb?url";
import scoutUrl from "../models/Scout.glb?url";
import { loadAnimations, type PlayAnimation } from "./animations";
import { type Combat, fighters } from "./combat";
import { chooseHair } from "./hair";

export function createArena(canvas: HTMLCanvasElement, initial: Combat) {
  if (!Engine.isSupported()) return null;
  const engine = new Engine(canvas, true, { preserveDrawingBuffer: true });
  engine.setSize(1400, 840);
  const scene = new Scene(engine);
  scene.clearColor = new Color4(0.035, 0.035, 0.1, 1);
  const camera = new FreeCamera("view", new Vector3(0, 13, -16), scene);
  camera.setTarget(new Vector3(0, 1, 0));
  camera.mode = 1;
  camera.orthoLeft = -7;
  camera.orthoRight = 7;
  camera.orthoTop = 4.2;
  camera.orthoBottom = -4.2;
  new HemisphericLight("sky", new Vector3(0, 1, 0), scene).intensity = 0.8;
  new DirectionalLight("key", new Vector3(1, -2, 1), scene).intensity = 1.1;
  function material(hex: string, glow = 0) {
    const m = new StandardMaterial(hex, scene);
    m.diffuseColor = Color3.FromHexString(hex);
    m.emissiveColor = m.diffuseColor.scale(glow);
    m.specularColor = Color3.Black();
    return m;
  }
  const stone = material("#3c4670"),
    edge = material("#19203e"),
    gold = material("#ffcb68", 0.45),
    magic = material("#9d93ff", 0.7);
  function disk(radius: number, y: number, height: number, m: StandardMaterial, sides = 64) {
    const mesh = CreateCylinder(
      "platform",
      { diameter: radius * 2, height, tessellation: sides },
      scene,
    );
    mesh.position.y = y;
    mesh.material = m;
    return mesh;
  }
  function ring(diameter: number, y: number, m: StandardMaterial, thickness = 0.045) {
    const mesh = CreateTorus("circle", { diameter, thickness, tessellation: 80 }, scene);
    mesh.position.y = y;
    mesh.material = m;
    return mesh;
  }
  disk(6, -0.55, 1, edge);
  disk(6.02, -0.24, 0.09, magic);
  disk(5.86, -0.05, 0.1, stone);
  for (const diameter of [11.45, 10.9, 3.2, 2.85]) ring(diameter, 0, magic);
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12;
    const rune = CreateBox("inlay", { width: 0.16, height: 0.025, depth: 0.16 }, scene);
    rune.position.set(Math.sin(a) * 5.58, 0, Math.cos(a) * 5.58);
    rune.rotation.y = a + Math.PI / 4;
    rune.material = gold;
    if (i % 3 === 0 && Math.cos(a) > -0.5) {
      const x = Math.sin(a) * 6.35,
        z = Math.cos(a) * 6.35;
      for (const part of [
        disk(0.42, -0.4, 3, edge, 8),
        disk(0.47, 1.1, 0.18, stone, 8),
        disk(0.4, 0.86, 0.06, gold, 8),
      ]) {
        part.position.x = x;
        part.position.z = z;
      }
      const crystal = CreateBox("crystal", { size: 0.44 }, scene);
      crystal.position.set(x, 1.75, z);
      crystal.rotation.set(0.79, 0, 0.79);
      crystal.material = magic;
    }
  }
  const models: { body: TransformNode; shadow: TransformNode; play?: PlayAnimation }[] =
    fighters.map(({ x, z, color }, i) => {
      const body = new TransformNode("fighter", scene);
      body.position.set(x, 0, z);
      body.rotation.y = i < 3 ? -0.84 : 0.84;
      const paint = material(color);
      const shadow = disk(0.72, 0.012, 0.02, edge);
      shadow.position.set(x, 0.012, z);
      const torso = disk(0.43, 0.55, 0.94, paint, 10);
      torso.parent = body;
      const helmet = CreateSphere("head", { diameter: 1.02, segments: 10 }, scene);
      helmet.parent = body;
      helmet.position.y = 1.28;
      helmet.material = paint;
      function block(
        x: number,
        y: number,
        z: number,
        width: number,
        height: number,
        depth: number,
        m: StandardMaterial,
      ) {
        const b = CreateBox("part", { width, height, depth }, scene);
        b.material = m;
        b.parent = body;
        b.position.set(x, y, z);
        return b;
      }
      block(0, 1.26, -0.4, 0.82, 0.34, 0.24, edge);
      for (const side of [-1, 1]) {
        block(side * 0.17, 1.26, -0.53, 0.08, 0.14, 0.04, gold);
        block(side * 0.46, 0.77, 0, 0.24, 0.43, 0.4, paint);
        if (i >= 3) block(side * 0.4, 1.75, 0, 0.16, 0.56, 0.18, gold).rotation.z = -side * 0.4;
      }
      const belt = disk(0.45, 0.44, 0.1, gold, 10);
      belt.parent = body;
      if (i === 4) body.scaling.scaleInPlace(1.16);
      return { body, shadow };
    });
  const rerollHair: Array<() => void> = [];
  const animations = loadAnimations(scene).catch((error) => {
    if (!scene.isDisposed) console.warn("Animation library unavailable", error);
    return undefined;
  });
  function loadFighter(index: number, url: string, scale = 1.4) {
    const fighter = models[index].body;
    const placeholder = fighter.getChildMeshes();
    return ImportMeshAsync(url, scene)
      .then(async ({ meshes, transformNodes }) => {
        const root = meshes[0];
        root.setEnabled(false);
        const library = await animations;
        if (scene.isDisposed) return;
        // Retarget in the original bind pose, before arena scaling and rotation.
        const model = models[index];
        const bodyType = url === knightUrl ? "male" : url === mageUrl ? "female" : undefined;
        if (bodyType) {
          const hair = meshes.filter((mesh) => mesh.name.startsWith("Hair_"));
          const randomize = () => {
            const selected = chooseHair(bodyType);
            for (const mesh of hair) mesh.isVisible = selected.includes(mesh.name);
          };
          randomize();
          rerollHair.push(randomize);
        }
        try {
          model.play = library?.(root, fighters[index].name, index);
        } catch (error) {
          console.warn("Animations unavailable for", fighters[index].name, error);
        }
        if (!model.play)
          for (const node of transformNodes) {
            if (node.name.startsWith("upperarm_"))
              node.rotate(Axis.Z, node.name.endsWith("_l") ? 1.18 : -1.18, Space.WORLD);
          }
        root.scaling.scaleInPlace(scale);
        root.parent = fighter;
        root.rotate(Axis.Y, Math.PI);
        root.setEnabled(true);
        scene.executeWhenReady(() => {
          for (const mesh of placeholder) mesh.dispose();
        });
      })
      .catch((error) => {
        if (!scene.isDisposed) console.warn("Using fallback for", fighters[index].name, error);
      });
  }
  let potion: TransformNode | undefined;
  async function equipFighters() {
    const { meshes, transformNodes } = await ImportMeshAsync(propsUrl, scene);
    if (scene.isDisposed) return;
    const root = meshes[0];
    root.setEnabled(false);
    for (const mesh of meshes) {
      if (mesh.material instanceof PBRMaterial) mesh.material.directIntensity = 2.5;
    }
    function equip(index: number, name: string) {
      const hand = models[index].body
        .getChildTransformNodes()
        .find((node) => node.name === "hand_r");
      const prop = [...meshes, ...transformNodes].find((node) => node.name === name);
      if (!prop || !hand) return;
      prop.parent = hand;
      prop.rotationQuaternion = null;
      return prop;
    }
    const sword = equip(0, "Sword_Bronze");
    if (sword) {
      sword.rotation.z = -1.45;
      sword.position.set(0.095, 0.1, 0);
      sword.scaling.setAll(1.15);
    }
    const book = equip(1, "Book_7");
    if (book) {
      book.position.set(0.09, 0.13, 0.03);
      book.rotation.x = 1.4;
      book.scaling.setAll(1.35);
    }
    potion = meshes.find((mesh) => mesh.name === "Potion_4");
    if (potion) {
      potion.parent = null;
      potion.setEnabled(false);
      potion.rotationQuaternion = null;
      potion.rotation.z = Math.PI / 2;
      potion.position.set(0.1, 0.08, 0);
    }
    root.dispose();
  }
  const ready = Promise.all([
    loadFighter(0, knightUrl),
    loadFighter(1, mageUrl),
    loadFighter(2, scoutUrl),
    loadFighter(3, impUrl),
    loadFighter(4, bruteUrl, 2.15),
  ]).then(async () => {
    if (scene.isDisposed) return;
    try {
      await equipFighters();
    } catch (error) {
      if (!scene.isDisposed) console.warn("Could not equip fantasy props", error);
    }
    if (!scene.isDisposed) await scene.whenReadyAsync();
  });
  const cursor = ring(1.75, 0.035, gold, 0.095);
  const orb = CreateSphere("spell", { diameter: 0.45 }, scene);
  orb.material = material("#c68aff", 1.5);
  const pulse = ring(1, 0, gold, 0.095);
  const green = material("#42ff9e", 1);
  const home = models.map(({ body }) => ({
    position: body.position.clone(),
    rotation: body.rotation.y,
  }));
  function place(index: number, x: number, z: number, yaw: number) {
    const { body, shadow } = models[index];
    body.position.set(x, 0, z);
    body.rotation.y = yaw;
    shadow.position.set(x, 0.012, z);
  }
  function settle(state: Combat) {
    potion?.setEnabled(false);
    orb.setEnabled(false);
    pulse.setEnabled(false);
    models.forEach(({ body, shadow, play }, i) => {
      const alive = state.hp[i] > 0;
      body.setEnabled(alive);
      shadow.setEnabled(alive);
      const { position, rotation } = home[i];
      place(i, position.x, position.z, rotation);
      if (alive) play?.(state.result ? "Dance_Loop" : undefined);
    });
    const active = fighters[state.actor];
    cursor.setEnabled(!state.result);
    cursor.position.set(active.x, 0.035, active.z);
  }
  settle(initial);
  engine.runRenderLoop(() => scene.render());
  return {
    ready,
    reset(state: Combat) {
      for (const randomize of rerollHair) randomize();
      settle(state);
    },
    settle,
    animate(action: Action, ms: number) {
      const {
        actor,
        target,
        heal,
        spell,
        reach,
        hit,
        windup,
        duration,
        impact,
        reaction,
        retreat,
        lethal,
      } = action;
      const from = fighters[actor],
        to = fighters[target];
      const dx = to.x - from.x,
        dz = to.z - from.z;
      const clamp = (v: number) => Math.max(0, Math.min(1, v));
      const progress = (ms - windup) / duration;

      const distance = Math.hypot(dx, dz);
      const approach = heal
        ? 0
        : Math.min(clamp(ms / windup), clamp(1 - (ms - windup - duration) / (retreat || 200)));
      const travel = spell || heal ? 0 : approach * (1 - reach / distance);
      const base = home[actor].rotation;
      const angle = Math.atan2(-dx, -dz) - base;
      place(
        actor,
        from.x + travel * dx,
        from.z + travel * dz,
        base + approach * Math.atan2(Math.sin(angle), Math.cos(angle)),
      );
      cursor.position.x = models[actor].body.position.x;
      cursor.position.z = models[actor].body.position.z;
      const play = models[actor].play;
      if (retreat && (ms < windup || progress > 1)) {
        if (approach > 0) play?.("Jog_Fwd_Loop", approach);
        else play?.();
      } else if (progress >= 0) {
        const frame = strikeFrame(action, ms);
        play?.(frame.clip, frame.progress);
      }
      if (heal && potion && !potion.isEnabled()) {
        const hand = models[actor].body
          .getChildTransformNodes()
          .find((node) => node.name === "hand_l");
        if (hand) {
          potion.parent = hand;
          potion.setEnabled(true);
        }
      }
      if (spell) {
        const flight = clamp((ms - windup) / (impact - windup));
        orb.setEnabled(ms < impact);
        orb.position.set(
          from.x + dx * flight,
          1.4 + 0.55 * Math.sin(Math.PI * flight),
          from.z + dz * flight,
        );
        orb.scaling.setAll(0.25 + 0.9 * clamp(ms / windup));
      }
      if (ms < impact) return;
      const elapsed = ms - impact;
      const wave = clamp(elapsed / (heal ? 480 : 280));
      pulse.material = heal ? green : spell ? magic : gold;
      pulse.setEnabled(wave < 1);
      pulse.position.set(to.x, heal ? 0.1 + wave * 2 : 1.1, to.z);
      pulse.scaling.setAll(0.25 + wave * 1.55);
      if (heal) return;
      const victim = models[target];
      if (lethal || elapsed < reaction) victim.play?.(hit, elapsed / reaction);
      else victim.play?.();
      if (lethal && elapsed >= reaction) {
        victim.body.setEnabled(false);
        victim.shadow.setEnabled(false);
      }
    },
    dispose() {
      engine.dispose();
    },
  };
}
