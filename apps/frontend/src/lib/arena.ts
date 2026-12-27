import { ImportMeshAsync } from "@babylonjs/core/Loading/sceneLoader";
import { type Action, strikeFrame } from "./action";
import { arenaViewport } from "./arena-viewport";
import { battleCamera, screensAttack } from "./battle-camera";
import "@babylonjs/loaders/glTF/2.0";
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
import { GLTFLoaderAnimationStartMode } from "@babylonjs/loaders/glTF/glTFFileLoader";
import cityUrl from "../models/Downtown.glb?url";
import propsUrl from "../models/FantasyProps.glb?url";
import pistolUrl from "../models/Gun_Pistol.glb?url";
import impUrl from "../models/Imp.glb?url";
import mageUrl from "../models/Mage.glb?url";
import knightUrl from "../models/Paladin.glb?url";
import bruteUrl from "../models/Puglin.glb?url";
import scoutUrl from "../models/Scout.glb?url";
import { loadAnimations, type PlayAnimation } from "./animations";
import { type Combat, fighters } from "./combat";
import { chooseHair } from "./hair";

export function createArena(canvas: HTMLCanvasElement, initial: Combat) {
  if (!Engine.isSupported()) return null;
  const engine = new Engine(canvas, true, { preserveDrawingBuffer: true });
  const software = /swiftshader|llvmpipe|softpipe/i.test(engine.getGlInfo().renderer);
  engine.setSize(software ? 640 : 1400, software ? 384 : 840);
  const scene = new Scene(engine);
  scene.clearColor = new Color4(0.035, 0.035, 0.1, 1);
  const camera = new FreeCamera("view", new Vector3(0, 13, -16), scene);
  camera.mode = 1;
  let rendering = false;
  const project = arenaViewport(canvas, engine, camera, software ? 640 : 2560, () => {
    if (rendering) scene.render();
  });
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  // glTF explicitly marks opaque materials, overriding Babylon's mesh visibility blending.
  const faded = new Map<PBRMaterial, number | null>();
  function frameCamera(action?: Action, ms = 0) {
    const view = battleCamera(reducedMotion.matches ? undefined : action, ms);
    project(view);
    const { blend } = view;
    canvas.parentElement?.style.setProperty("--hud-opacity", String(Math.max(0, 1 - blend * 6)));
    cursor.setEnabled(blend < 0.05);
    models.forEach((_, i) => {
      const opacity = action && screensAttack(action, i) ? (1 - blend) ** 2 : 1;
      setOpacity(i, opacity);
    });
  }
  function setOpacity(index: number, opacity: number) {
    const { body, shadow } = models[index];
    if (shadow.visibility === opacity) return;
    shadow.visibility = opacity;
    for (const mesh of body.getChildMeshes()) {
      const material = mesh.material;
      if (material instanceof PBRMaterial) {
        if (opacity < 1 && !faded.has(material)) {
          faded.set(material, material.transparencyMode);
          material.transparencyMode = PBRMaterial.PBRMATERIAL_ALPHABLEND;
        } else if (opacity === 1 && faded.has(material)) {
          material.transparencyMode = faded.get(material) ?? null;
          faded.delete(material);
        }
      }
      mesh.visibility = opacity;
    }
  }
  new HemisphericLight("sky", new Vector3(0, 1, 0), scene).intensity = 0.8;
  new DirectionalLight("key", new Vector3(1, -2, 1), scene).intensity = 1.1;
  function material(hex: string, glow = 0) {
    const m = new StandardMaterial(hex, scene);
    m.diffuseColor = Color3.FromHexString(hex);
    m.emissiveColor = m.diffuseColor.scale(glow);
    m.specularColor = Color3.Black();
    return m;
  }
  const shade = material("#101222"),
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
  shade.alpha = 0.55;
  const models: { body: TransformNode; shadow: ReturnType<typeof disk>; play?: PlayAnimation }[] =
    fighters.map(({ x, z, color }, i) => {
      const body = new TransformNode("fighter", scene);
      body.position.set(x, 0, z);
      body.rotation.y = i === 2 ? -1.94 : i < 3 ? -0.84 : 0.84;
      const paint = material(color);
      const shadow = disk(0.72, 0.012, 0.02, shade);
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
    return ImportMeshAsync(url, scene, {
      pluginOptions: { gltf: { animationStartMode: GLTFLoaderAnimationStartMode.NONE } },
    })
      .then(async ({ meshes, transformNodes }) => {
        if (url === knightUrl) {
          for (const mesh of meshes)
            if (mesh.material instanceof PBRMaterial) mesh.material.directIntensity = 4;
        }
        const root = meshes[0];
        root.setEnabled(false);
        const library = await animations;
        if (scene.isDisposed) return;
        // Retarget in the original bind pose, before arena scaling and rotation.
        const model = models[index];
        if (url === mageUrl) {
          const hair = meshes.filter((mesh) => mesh.name.startsWith("Hair_"));
          const randomize = () => {
            const selected = chooseHair("female");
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
  let potionScale = Vector3.One();
  let muzzle: TransformNode | undefined;
  async function equipScout() {
    const { meshes } = await ImportMeshAsync(pistolUrl, scene);
    if (scene.isDisposed) return;
    const hand = models[2].body.getChildTransformNodes().find((node) => node.name === "hand_r");
    const gun = meshes.find((mesh) => mesh.name === "Gun_Pistol");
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
  }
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
      potionScale = potion.scaling.clone();
    }
    root.dispose();
  }
  async function loadStreet() {
    const { transformNodes } = await ImportMeshAsync(cityUrl, scene);
    if (scene.isDisposed) return;
    // Continue the kit's 6 m sections beyond the tactical camera's footprint.
    // The Scout looks diagonally past the rightmost building on ultrawide screens.
    const building = transformNodes.find(
      (node) => node.name === "Building_Medium_2_001" && node.position.x < 0,
    );
    if (building) {
      const extension = building.clone("east block", building.parent);
      if (extension) extension.position.x = 2 * building.position.x;
    }
    const tile = transformNodes.find((node) => node.name === "Street_2Lane");
    if (!tile) return;
    for (const x of [-18, -12, -6, 0, 6, 12]) {
      for (const z of [-14.16, 0]) {
        if (z === 0 && Math.abs(x) < 12) continue;
        const copy = tile.clone("street extension", tile.parent);
        copy?.position.set(x, tile.position.y, z);
      }
    }
  }
  const ready = Promise.all([
    loadStreet().catch((error) => {
      if (!scene.isDisposed) {
        console.warn("Could not load downtown", error);
        disk(10, -0.05, 0.1, edge);
      }
    }),
    loadFighter(0, knightUrl),
    loadFighter(1, mageUrl),
    loadFighter(2, scoutUrl),
    loadFighter(3, impUrl),
    loadFighter(4, bruteUrl, 2.15),
  ]).then(async () => {
    if (scene.isDisposed) return;
    try {
      await Promise.all([equipFighters(), equipScout()]);
    } catch (error) {
      if (!scene.isDisposed) console.warn("Could not equip props", error);
    }
    if (!scene.isDisposed && !reducedMotion.matches) {
      // Compile the blended material variants behind the loading screen.
      for (const i of models.keys()) setOpacity(i, 0.5);
      await scene.whenReadyAsync();
      if (scene.isDisposed) return;
      for (const i of models.keys()) setOpacity(i, 1);
    }
    if (!scene.isDisposed) await scene.whenReadyAsync();
    if (!scene.isDisposed) {
      rendering = true;
      engine.runRenderLoop(() => scene.render());
    }
  });
  const cursor = ring(1.75, 0.035, gold, 0.095);
  const orb = CreateSphere("spell", { diameter: 0.45 }, scene);
  orb.material = material("#c68aff", 1.5);
  const tracer = CreateBox("Tracer", { width: 0.035, height: 0.035, depth: 1 }, scene);
  const flash = CreateSphere("Muzzle flash", { diameter: 0.27 }, scene);
  tracer.material = flash.material = material("#78ffec", 1.6);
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
    frameCamera();
    tracer.setEnabled(false);
    flash.setEnabled(false);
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
  return {
    ready,
    reset(state: Combat) {
      for (const randomize of rerollHair) randomize();
      settle(state);
    },
    settle,
    animate(action: Action, ms: number) {
      frameCamera(action, ms);
      const {
        actor,
        target,
        heal,
        spell,
        shot,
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
      // Let the camera widen before the melee fighter crosses back to formation.
      const retreatStart = action.pullback ? action.finish - retreat : windup + duration;
      const returning = retreat > 0 && ms >= retreatStart;
      const approach = heal
        ? 0
        : Math.min(
            clamp(ms / windup),
            retreat
              ? clamp(1 - (ms - retreatStart) / retreat)
              : clamp(1 - (ms - windup - duration) / 200),
          );
      const travel = !reach ? 0 : approach * (1 - reach / distance);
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
      if (retreat && (ms < windup || returning)) {
        if (approach > 0) play?.("Jog_Fwd_Loop", approach);
        else play?.();
      } else if (progress > 1 && action.pullback) {
        play?.();
      } else if (progress >= 0) {
        const frame = strikeFrame(action, ms);
        play?.(frame.clip, frame.progress);
      }
      if (heal && potion && !potion.isEnabled()) {
        // The Paladin's Mixamo rig uses centimeters.
        const units = actor === 0 ? 100 : 1;
        const hand = models[actor].body
          .getChildTransformNodes()
          .find((node) => node.name === (actor === 0 ? "mixamorig:LeftHand" : "hand_l"));
        if (hand) {
          potion.parent = hand;
          potion.position.set(0.1 * units, 0.08 * units, 0);
          potionScale.scaleToRef(units, potion.scaling);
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
      if (shot) {
        const firing = ms >= windup && ms < impact + (action.pullback ? 240 : 160);
        tracer.setEnabled(firing);
        flash.setEnabled(firing);
        if (firing) {
          const origin = muzzle?.getAbsolutePosition() ?? new Vector3(from.x, 1.8, from.z);
          const end = new Vector3(to.x, 1.42, to.z);
          flash.position.copyFrom(origin);
          tracer.position.copyFrom(Vector3.Center(origin, end));
          tracer.scaling.z = Vector3.Distance(origin, end);
          tracer.lookAt(end);
        }
      }
      if (ms < impact) return;
      const elapsed = ms - impact;
      const wave = clamp(elapsed / (heal ? 480 : action.pullback ? 380 : 280));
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
