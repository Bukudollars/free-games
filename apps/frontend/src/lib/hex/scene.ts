import { roster } from "./encounters";
import "@babylonjs/core/Meshes/instancedMesh";
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { Engine } from "@babylonjs/core/Engines/engine";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { CreateCylinder } from "@babylonjs/core/Meshes/Builders/cylinderBuilder";
import { CreateSphere } from "@babylonjs/core/Meshes/Builders/sphereBuilder";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { Scene } from "@babylonjs/core/scene";
import { AnimationController } from "./animation-controller";
import { boardLayout, type Highlights } from "./board";
import type { CombatManager, Resolution } from "./combat-manager";
import { gridMesh } from "./grid-mesh";
import type { HexTile } from "./hex-grid";
import { capturePortraits } from "./portraits";

export function createHexScene(canvas: HTMLCanvasElement, game: CombatManager, fast: boolean) {
  const engine = new Engine(canvas, !fast, { preserveDrawingBuffer: true });
  const scene = new Scene(engine);
  scene.clearColor = new Color4(0.045, 0.055, 0.1, 1);
  const { grid, config } = game;
  const { radius } = grid;
  const layout = boardLayout(grid);
  const width = fast ? 640 : /swiftshader|llvmpipe/i.test(engine.getGlInfo().renderer) ? 900 : 1600;
  engine.setSize(width, Math.round((width * layout.height) / layout.width));
  const camera = new FreeCamera(
    "Tactical",
    new Vector3(0, layout.center + 25 * 0.84, -25 * layout.elevation),
    scene,
  );
  camera.setTarget(new Vector3(0, layout.center, 0));
  camera.mode = 1;
  camera.orthoLeft = -layout.width / 2;
  camera.orthoRight = layout.width / 2;
  camera.orthoTop = layout.height / 2;
  camera.orthoBottom = -layout.height / 2;
  new HemisphericLight("Sky", Vector3.Up(), scene).intensity = 0.78;
  new DirectionalLight("Sun", new Vector3(1, -2, 1), scene).intensity = 1.1;
  function paint(hex: string) {
    const mat = new StandardMaterial(hex, scene);
    mat.diffuseColor = Color3.FromHexString(hex);
    mat.specularColor = Color3.Black();
    return mat;
  }
  const ground = CreateBox(
    "Plaza",
    { width: layout.width * 1.4, depth: layout.height * 2, height: 0.1 },
    scene,
  );
  ground.position.y = -0.065;
  ground.material = paint("#263145");
  let board = grid;
  const draw = gridMesh(scene, grid, config.colors);
  // Share one Babylon instance source per piece across all matching tiles.
  for (const kind of ["none", "partial", "heavy", "full"] as const) {
    const tiles = grid.tiles.filter((t) => t.blocked && (t.terrain?.cover ?? "none") === kind);
    const height = tiles[0]?.terrain?.height ?? 0.1;
    function piece(
      name: string,
      color: string,
      w: number,
      h: number,
      d: number,
      x = 0,
      y = h / 2,
      z = 0,
    ) {
      const base = CreateBox(
        name,
        { width: w * radius, height: h * radius, depth: d * radius },
        scene,
      );
      base.material = paint(color);
      base.setEnabled(false);
      for (const tile of tiles) {
        const pos = grid.world(tile);
        const mesh = base.createInstance(name);
        mesh.position.set(pos.x + x * radius, (y + 0.05) * radius, pos.z + z * radius);
        mesh.setEnabled(true);
      }
    }
    if (kind === "partial") {
      piece("Wooden crate", "#a46134", 1.17, height, 1);
      for (const x of [-0.42, 0.42]) piece("Brass band", "#ffbe62", 0.11, height + 0.04, 1.04, x);
    } else if (kind === "heavy") {
      piece("Boulder", "#596f90", 1.28, height * 0.72, 1.12);
      piece("Stone crown", "#97afca", 0.91, height * 0.32, 0.86, -0.1, height * 0.86);
    } else if (kind === "full") {
      piece("Solid wall", "#773746", 1.44, height, 0.55);
      piece("Parapet", "#fc727b", 1.5, 0.12, 0.64, 0, height);
      for (const x of [-0.59, 0.59]) piece("Pillar", "#b95260", 0.24, height, 0.76, x);
    } else {
      piece("Grate", "#141822", 1.25, height, 1.1);
      for (const x of [-0.48, -0.16, 0.16, 0.48])
        piece("Slat", "#65748a", 0.12, height + 0.02, 1.1, x);
    }
  }
  function position(tile: HexTile) {
    const { x, z } = grid.world(tile);
    return new Vector3(x, 0.05 * radius, z);
  }
  // Reserve one independent rig per simultaneous instance, reusing it across waves.
  const slots = [
    ...new Map(
      [...roster(config, 1), ...roster(config, 2)].map((slot) => [slot.instanceKey, slot]),
    ).values(),
  ];
  const indices = new Map(slots.map((slot, i) => [slot.instanceKey, i]));
  const pool = slots.map(({ spawn, instanceKey }) => {
    const base = CreateCylinder("Team", { height: 0.05, diameter: 1.14, tessellation: 24 }, scene);
    base.material = paint(spawn.player ? config.colors.player : config.colors.enemy);
    const body = new TransformNode(instanceKey, scene);
    body.scaling.setAll(radius);
    const pawn = CreateCylinder(
      "Pawn",
      { height: 1.25, diameterTop: 0.54, diameterBottom: 0.8, tessellation: 8 },
      scene,
    );
    pawn.parent = body;
    pawn.position.y = 0.65;
    pawn.material = base.material;
    const head = CreateBox("Helmet", { size: 0.53 }, scene);
    head.parent = body;
    head.position.y = 1.45;
    head.material = paint("#dedfea");
    base.parent = body;
    return body;
  });
  const bolt = CreateSphere("Fire Bolt", { diameter: 0.38 * radius, segments: 8 }, scene);
  const glow = paint("#83eaff");
  glow.emissiveColor = Color3.FromHexString("#83eaff");
  bolt.material = glow;
  bolt.setEnabled(false);
  const missiles: (typeof bolt)[] = [];
  function missileMesh(index: number) {
    if (missiles[index]) return missiles[index];
    const mesh = CreateSphere(
      `Force missile ${index}`,
      { diameter: 0.24 * radius, segments: 8 },
      scene,
    );
    mesh.material = glow;
    mesh.setEnabled(false);
    missiles[index] = mesh;
    return mesh;
  }
  const arrow = CreateBox(
    "Longbow arrow",
    { width: 0.035 * radius, height: 0.035 * radius, depth: 0.85 * radius },
    scene,
  );
  const flash = paint("#ffc04a");
  flash.emissiveColor = Color3.FromHexString("#ffc04a");
  arrow.material = flash;
  const tip = CreateCylinder(
    "Arrowhead",
    { height: 0.2 * radius, diameterTop: 0, diameterBottom: 0.15 * radius, tessellation: 4 },
    scene,
  );
  tip.parent = arrow;
  tip.rotation.x = -Math.PI / 2;
  tip.position.z = -0.5 * radius;
  tip.material = flash;
  arrow.setEnabled(false);
  const animations = pool.map(() => new AnimationController());
  let bodies: TransformNode[] = [];
  let controllers: AnimationController[] = [];
  let portraits: (string | undefined)[] = [];
  let portraitPool: (string | undefined)[] = [];
  function reset(state: CombatManager) {
    game = state;
    board = state.grid;
    for (const body of pool) body.setEnabled(false);
    const mapping = state.units.map((unit) => {
      const index = indices.get(unit.instanceKey);
      if (index === undefined) throw Error(`Missing encounter model for ${unit.name}`);
      return index;
    });
    bodies = mapping.map((i) => pool[i]);
    controllers = mapping.map((i) => animations[i]);
    portraits = mapping.map((i) => portraitPool[i]);
    for (const unit of state.units) {
      const body = bodies[unit.id];
      body.position.copyFrom(position(unit.tile));
      body.rotation.y = unit.player ? -Math.PI / 2 : Math.PI / 2;
      body.setEnabled(unit.hp > 0);
      controllers[unit.id].equip(unit);
    }
  }
  reset(game);
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const ready = (async () => {
    if (!fast) {
      const { loadModels } = await import("./models");
      if (scene.isDisposed) return;
      const templates = await loadModels(scene, grid, slots, pool, animations);
      if (scene.isDisposed) return;
      const shaft = templates.get("arrow")?.clone("KayKit arrow", arrow);
      if (shaft) {
        arrow.isVisible = false;
        tip.setEnabled(false);
        shaft.rotationQuaternion = null;
        shaft.rotation.y = Math.PI;
        shaft.scaling.setAll(0.78 * radius);
      }
      if (!scene.isDisposed) reset(game);
    }
    if (scene.isDisposed) return;
    await scene.whenReadyAsync();
    if (scene.isDisposed) return;
    if (fast) scene.render();
    else {
      try {
        for (const body of pool) body.setEnabled(true);
        portraitPool = capturePortraits(scene, canvas, pool, slots);
      } catch (error) {
        console.warn("Portraits unavailable", error);
      } finally {
        reset(game);
      }
      engine.runRenderLoop(() => scene.render());
    }
  })();
  let pending = 0;
  let finish: (() => void) | undefined;
  function turn(from: number, to: number, t: number) {
    const delta = to - from;
    return from + Math.atan2(Math.sin(delta), Math.cos(delta)) * Math.min(1, t);
  }
  function play(
    event: Resolution,
    onImpact: (attack: Extract<Resolution, { type: "attack" | "heal" }>) => void,
  ): Promise<void> {
    if (event.type === "blinkStep") {
      bodies[event.actor].position.copyFrom(position(event.to));
      return Promise.resolve();
    }
    if (event.type === "switch") {
      controllers[event.actor].equip(game.units[event.actor]);
      return Promise.resolve();
    }
    if (
      event.type === "cover" ||
      event.type === "end" ||
      event.type === "raiseShield" ||
      event.type === "potion"
    )
      return Promise.resolve();
    const { actor } = event;
    const body = bodies[actor],
      animation = controllers[actor];
    const origin = position(event.from);
    const route =
      event.type === "move"
        ? [origin, ...event.path.map(position)]
        : [
            origin,
            position(event.type === "attack" && event.direction ? event.direction : event.to),
          ];
    const spell =
      event.type === "attack" && event.spellId ? config.spells[event.spellId] : undefined;
    const attack = spell
      ? "damage" in spell && spell.damage === "radiant"
        ? "radiant"
        : "bolt"
      : game.units[actor].attack;
    const castTime =
      attack === "radiant" ? (event.type === "attack" && event.alternate ? 1500 : 1100) : 600;
    const release = attack === "shot" ? 220 : castTime * 0.8;
    const impact = attack === "melee" ? 250 : release + (attack === "shot" ? 280 : 260);
    const hits =
      event.type === "attack"
        ? [event, ...(event.additionalHits ?? []).map((hit) => ({ ...event, ...hit }))]
        : [];
    const duration =
      event.type === "move"
        ? event.path.length * 220
        : event.type === "heal" || event.type === "support"
          ? 1500
          : impact + (hits.some((hit) => hit.dead) ? 1020 : 600);
    const start = performance.now();
    if (event.type === "move") animation.walk();
    return new Promise((resolve) => {
      finish = resolve;
      let impacted = false;
      function sample(now: number) {
        const elapsed = fast || reduced.matches ? duration : Math.max(0, now - start);
        const progress = Math.min(1, elapsed / duration);
        if (event.type === "move") {
          const step = progress * (route.length - 1);
          const i = Math.min(route.length - 2, Math.floor(step));
          const a = route[i],
            b = route[i + 1];
          Vector3.LerpToRef(a, b, step - i, body.position);
          const yaw = Math.atan2(a.x - b.x, a.z - b.z);
          const previous = i ? Math.atan2(route[i - 1].x - a.x, route[i - 1].z - a.z) : startAngle;
          body.rotation.y = turn(previous, yaw, (step - i) * 3);
        } else if (event.type === "heal" || event.type === "support") {
          if (actor !== event.target)
            body.rotation.y = turn(
              startAngle,
              Math.atan2(origin.x - route[1].x, origin.z - route[1].z),
              elapsed / 180,
            );
          animation.ranged(
            game.units[actor].model === "cleric" ? "radiant" : "bolt",
            progress,
            true,
          );
          if (!impacted && progress >= 0.7) {
            impacted = true;
            if (event.type === "heal") onImpact(event);
          }
        } else if (event.type === "attack") {
          const { target } = event;
          const yaw = Math.atan2(origin.x - route[1].x, origin.z - route[1].z);
          body.rotation.y = turn(startAngle, yaw, elapsed / 120);
          bodies[target].rotation.y = turn(targetAngle, yaw + Math.PI, elapsed / 120);
          if (attack !== "melee") {
            const shot = attack === "shot";
            const projectile = shot ? arrow : bolt;
            if (!shot)
              glow.emissiveColor = Color3.FromHexString(
                event.element
                  ? {
                      acid: "#b6fc34",
                      cold: "#85ecff",
                      fire: "#ff5419",
                      lightning: "#ad9cff",
                      poison: "#42c759",
                      thunder: "#d1e0ff",
                    }[event.element]
                  : attack === "radiant"
                    ? "#ffe379"
                    : event.missiles
                      ? "#a58cff"
                      : spell?.kind === "strike"
                        ? {
                            cold: "#85ecff",
                            lightning: "#ad9cff",
                            necrotic: "#952ccf",
                            acid: "#b6fc34",
                            radiant: "#ffe379",
                          }[spell.damage]
                        : "#ff5419",
              );
            animation.ranged(
              attack === "radiant" && game.units[actor].model !== "cleric" ? "bolt" : attack,
              Math.min(1, shot ? Math.max(0, elapsed - 112) / 540 : elapsed / castTime),
              event.alternate,
            );
            const t = Math.max(0, Math.min(1, (elapsed - release) / (impact - release)));
            if (event.cone) {
              event.cone.forEach((tile, i) => {
                const ember = missileMesh(i);
                ember.setEnabled(t > 0 && t < 1);
                Vector3.LerpToRef(origin, position(tile), t, ember.position);
                ember.position.y += radius * (1 - 0.6 * t);
                ember.scaling.setAll(1 + 3 * Math.sin(Math.PI * t));
              });
            } else if (event.missiles) {
              event.missiles.forEach((tile, i, all) => {
                const mesh = missileMesh(i);
                mesh.scaling.setAll(1);
                mesh.setEnabled(t > 0 && t < 1);
                Vector3.LerpToRef(origin, position(tile), t, mesh.position);
                const arc = radius * Math.sin(Math.PI * t);
                const spread = all.length === 1 ? 0 : (2 * i) / (all.length - 1) - 1;
                mesh.position.y += radius + arc * (1.3 + spread * 0.65);
                mesh.position.x += spread * arc;
              });
            }
            projectile.setEnabled(!event.cone && !event.missiles && t > 0 && t < 1);
            projectile.rotation.y = yaw;
            Vector3.LerpToRef(origin, route[1], t, projectile.position);
            projectile.position.y +=
              radius *
              (1 + (shot ? 0.4 * (1 - t) + 0.6 * Math.sin(Math.PI * t) : Math.sin(Math.PI * t)));
          } else animation.strike(event.alternate, Math.min(1, elapsed / 800));
          if (!impacted && elapsed >= impact) {
            impacted = true;
            hits.forEach(onImpact);
          }
          for (const hit of hits) {
            if (hit.damage && elapsed >= impact)
              controllers[hit.target].react(
                hit.dead,
                Math.min(1, (elapsed - impact) / (hit.dead ? 1000 : 550)),
              );
            if (progress === 1) {
              if (hit.dead) bodies[hit.target].setEnabled(false);
              else controllers[hit.target].idle();
            }
          }
        }
        if (progress < 1) {
          pending = requestAnimationFrame(sample);
          return;
        }
        animation.idle();
        finish = undefined;
        resolve();
      }
      const startAngle = body.rotation.y;
      const targetAngle = event.type === "attack" ? bodies[event.target].rotation.y : 0;
      sample(start);
    });
  }
  return {
    ready,
    get portraits() {
      return portraits;
    },
    play,
    reset,
    highlight(data: Highlights) {
      draw(data, board);
      if (fast && !scene.isDisposed) scene.render();
    },
    dispose() {
      cancelAnimationFrame(pending);
      finish?.();
      engine.dispose();
    },
  };
}
export type HexScene = ReturnType<typeof createHexScene>;
