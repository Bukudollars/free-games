import { roster } from "./encounters";
import "@babylonjs/core/Meshes/instancedMesh";
import { FreeCamera } from "@babylonjs/core/Cameras/freeCamera";
import { Engine } from "@babylonjs/core/Engines/engine";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { CreateBox } from "@babylonjs/core/Meshes/Builders/boxBuilder";
import { CreateCylinder } from "@babylonjs/core/Meshes/Builders/cylinderBuilder";
import { CreateGround } from "@babylonjs/core/Meshes/Builders/groundBuilder";
import { CreateSphere } from "@babylonjs/core/Meshes/Builders/sphereBuilder";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { Scene } from "@babylonjs/core/scene";
import { AnimationController } from "./animation-controller";
import { boardLayout, type Highlights } from "./board";
import type { CombatManager, Resolution } from "./combat-manager";
import { gridMesh } from "./grid-mesh";
import { crossing, type HexTile } from "./hex-grid";
import { capturePortraits } from "./portraits";

export function createHexScene(canvas: HTMLCanvasElement, game: CombatManager, fast: boolean) {
  const engine = new Engine(canvas, !fast, { preserveDrawingBuffer: true });
  const scene = new Scene(engine);
  scene.clearColor = new Color4(0.045, 0.055, 0.1, 1);
  const { grid, config } = game;
  const { radius } = grid;
  const layout = boardLayout(grid);
  const width = fast ? 640 : /swiftshader|llvmpipe/i.test(engine.getGlInfo().renderer) ? 900 : 1600;
  const camera = new FreeCamera(
    "Tactical",
    new Vector3(0, layout.center + 25 * layout.depthScale, -25 * layout.elevation),
    scene,
  );
  camera.setTarget(new Vector3(0, layout.center, 0));
  camera.mode = 1;
  new HemisphericLight("Sky", Vector3.Up(), scene).intensity = 0.78;
  new DirectionalLight("Sun", new Vector3(1, -2, 1), scene).intensity = 1.1;
  function paint(hex: string) {
    const mat = new StandardMaterial(hex, scene);
    mat.diffuseColor = Color3.FromHexString(hex);
    mat.specularColor = Color3.Black();
    return mat;
  }
  // A repeating stone plaza extends beyond the playable mesh on every side.
  const ground = CreateGround("Plaza", { width: 1, height: 1 }, scene);
  ground.position.y = -0.015 * radius;
  ground.isPickable = false;
  const paving = new DynamicTexture("Paving", 256, scene, true);
  paving.wrapU = paving.wrapV = Texture.WRAP_ADDRESSMODE;
  const ctx = paving.getContext();
  ctx.fillStyle = "#172134";
  ctx.fillRect(0, 0, 256, 256);
  const stones = ["#263145", "#29354a", "#232e41", "#263245"];
  for (let row = 0; row < 8; row++) {
    for (let col = -1; col < 4; col++) {
      ctx.fillStyle = stones[(row * 3 + col + 5) % stones.length];
      ctx.fillRect(col * 64 + (row % 2) * 32, row * 32, 62, 30);
    }
  }
  paving.update();
  const plaza = paint("#ffffff");
  plaza.diffuseTexture = paving;
  ground.material = plaza;
  function setView({ width: span, height, bounds }: ReturnType<typeof boardLayout>) {
    const aspect = span / height;
    const renderWidth = Math.max(1, Math.round(width * Math.min(1, aspect)));
    const renderHeight = Math.max(1, Math.round(renderWidth / aspect));
    if (canvas.width !== renderWidth || canvas.height !== renderHeight)
      engine.setSize(renderWidth, renderHeight);
    Object.assign(camera, bounds);
    // Keep even the near edge in front of the camera on portrait screens.
    const distance = Math.max(25, height);
    camera.position.set(
      0,
      layout.center + distance * layout.depthScale,
      -distance * layout.elevation,
    );
    ground.scaling.x = span * 1.5;
    ground.scaling.z = height * 1.6;
    paving.uScale = ground.scaling.x / (8 * radius);
    paving.vScale = ground.scaling.z / (8 * radius);
  }
  setView(layout);
  let board = grid;
  let terrain = buildTerrain(board);
  function buildTerrain(grid: CombatManager["grid"]) {
    const root = new TransformNode("Arena", scene);
    const draw = gridMesh(scene, grid, config.colors, root);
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
        base.parent = root;
        base.material = paint(color);
        base.setEnabled(false);
        for (const tile of tiles) {
          const pos = grid.world(tile);
          const mesh = base.createInstance(name);
          mesh.parent = root;
          mesh.position.set(
            pos.x + x * radius,
            grid.height(tile) + (y + 0.05) * radius,
            pos.z + z * radius,
          );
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
    // Build each cliff once, from its upper tile.
    for (const tile of grid.tiles) {
      const height = grid.height(tile);
      const { x, z } = grid.world(tile);
      if (tile.stairs) {
        const upper = grid.tiles[tile.stairs.upper];
        const end = grid.world(upper);
        const steps = new TransformNode(tile.stairs.ramp ? "Ramp" : "Stairs", scene);
        steps.parent = root;
        steps.position.set(x, height + 0.05 * radius, z);
        steps.rotation.y = Math.atan2(end.x - x, end.z - z);
        const run = Math.sqrt(3) * radius;
        const rise = grid.height(upper) - height;
        if (tile.stairs.ramp) {
          const thickness = 0.08 * radius;
          const slope = CreateBox(
            "Ramp surface",
            {
              width: radius * 0.97,
              height: thickness,
              depth: Math.hypot(run, rise),
            },
            scene,
          );
          slope.parent = steps;
          slope.rotation.x = -Math.atan2(rise, run);
          slope.position.y = rise / 2 - (thickness * Math.cos(slope.rotation.x)) / 2;
          slope.position.z = (-thickness * Math.sin(slope.rotation.x)) / 2;
          slope.material = paint("#82d6ba");
        } else {
          const depth = run / 5;
          for (let i = 0; i < 5; i++) {
            const h = (rise * (i + 1)) / 6;
            const tread = CreateBox(
              "Stone tread",
              { width: radius * 0.97, height: h, depth },
              scene,
            );
            tread.parent = steps;
            tread.position.set(0, h / 2, (i - 2) * depth);
            tread.material = paint(i % 2 ? "#4b978e" : "#82d6ba");
          }
        }
      }
      if (!height) continue;
      const stone = CreateCylinder(
        "Terrace",
        { height, diameter: 2 * radius, tessellation: 6 },
        scene,
      );
      stone.rotation.y = Math.PI / 6;
      stone.parent = root;
      stone.position.set(x, height / 2, z);
      stone.material = paint("#374658");
      for (const low of grid.neighbors(tile)) {
        const rise = height - grid.height(low);
        if (rise <= 0) continue;
        const kind = crossing(tile, low);
        if (!kind) continue;
        const end = grid.world(low);
        const yaw = Math.atan2(end.x - x, end.z - z);
        const edge = new TransformNode("Cliff edge", scene);
        edge.parent = root;
        edge.position.set((x + end.x) / 2, height + 0.06 * radius, (z + end.z) / 2);
        edge.rotation.y = yaw;
        function bar(
          color: string,
          w: number,
          d: number,
          side: number,
          forward: number,
          drop: number,
          pitch = 0,
        ) {
          const mesh = CreateBox(
            kind ?? "edge",
            { width: w * radius, height: 0.06 * radius, depth: d * radius },
            scene,
          );
          mesh.parent = edge;
          mesh.position.set(side * radius, -drop, forward * radius);
          mesh.rotation.x = pitch;
          mesh.material = paint(color);
        }
        if (kind === "wall") {
          bar("#b87861", 0.96, 0.095, 0, -0.055, 0);
          continue;
        }
        // Both rails and every rung sit in the same vertical plane.
        const offset = 0.06;
        const pitch = Math.PI / 2;
        const intervals = Math.round(rise / (Math.sqrt(3) * radius)) * 6;
        for (const side of [-0.32, 0.32])
          bar(
            "#ffbe62",
            0.075,
            rise / radius + 0.16,
            side,
            offset,
            rise / 2 - 0.08 * radius,
            pitch,
          );
        for (let i = 0; i <= intervals; i++)
          bar("#ffce78", 0.67, 0.07, 0, offset, (rise * i) / intervals, pitch);
      }
    }
    return { root, draw };
  }
  function position(tile: HexTile) {
    const { x, z } = grid.world(tile);
    return new Vector3(x, grid.surfaceHeight(tile) + 0.05 * radius, z);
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
    if (board !== state.grid) {
      terrain.root.dispose(false, true);
      board = state.grid;
      terrain = buildTerrain(board);
    }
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
    if (event.type === "heal" && !event.spellId) {
      onImpact(event);
      return Promise.resolve();
    }
    if (event.type === "move" && !event.path.length) return Promise.resolve();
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
      event.type === "huntPrey" ||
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
    const climb =
      event.type === "move"
        ? event.path.map((tile, i) => {
            const previous = i ? event.path[i - 1] : event.from;
            return crossing(previous, tile) === "ladder"
              ? Math.abs(previous.elevation - tile.elevation)
              : 0;
          })
        : [];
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
        ? climb.reduce((time, levels) => time + 220 + levels * 300, 0)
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
          let local = progress * duration;
          let i = 0;
          while (i < climb.length - 1 && local >= 220 + climb[i] * 300) {
            local -= 220 + climb[i] * 300;
            i++;
          }
          const a = route[i],
            b = route[i + 1];
          const vertical = climb[i] * 300;
          if (vertical) {
            // Approach the ladder from either landing, climb, then step off.
            const edge = 0.5 + (a.y > b.y ? 1 : -1) * 0.15;
            const horizontal =
              edge * Math.min(1, local / 110) +
              (1 - edge) * Math.max(0, (local - 110 - vertical) / 110);
            Vector3.LerpToRef(a, b, horizontal, body.position);
            body.position.y =
              a.y + (b.y - a.y) * Math.max(0, Math.min(1, (local - 110) / vertical));
          } else Vector3.LerpToRef(a, b, local / 220, body.position);
          const yaw = Math.atan2(a.x - b.x, a.z - b.z);
          const previous = i ? Math.atan2(route[i - 1].x - a.x, route[i - 1].z - a.z) : startAngle;
          body.rotation.y = turn(previous, yaw, (local / 220) * 3);
        } else if (event.type === "heal" || event.type === "support") {
          if (actor !== event.target)
            body.rotation.y = turn(
              startAngle,
              Math.atan2(origin.x - route[1].x, origin.z - route[1].z),
              elapsed / 180,
            );
          animation.ranged("bolt", progress);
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
              attack,
              Math.min(1, shot ? Math.max(0, elapsed - 112) / 540 : elapsed / castTime),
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
    setView,
    highlight(data: Highlights) {
      terrain.draw(data, board);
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
