// Run with node scripts/outfits.mjs from apps/frontend after updating character assets.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const kit = "assets/Modular Character Outfits - Fantasy[Standard]";
const models = "src/models";
const textureCache = new Map();
function texture(path) {
  if (!textureCache.has(path)) {
    // The 4K source atlases are much larger than the fighters on the battle screen.
    textureCache.set(
      path,
      execFileSync("convert", [path, "-resize", "1024x1024>", "-strip", "png:-"], {
        maxBuffer: 8 * 1024 * 1024,
      }),
    );
  }
  return textureCache.get(path);
}
function words(...values) {
  const bytes = Buffer.alloc(values.length * 4);
  for (const [i, value] of values.entries()) bytes.writeUInt32LE(value, i * 4);
  return bytes;
}
// Outfits include boots, gloves and sleeves. Keep only exposed head and neck
// triangles in the generated model so limbs cannot poke through clothing.
function maskBody(model, bin, role) {
  const node = model.nodes.find((n) => /^(Superhero_(Female|Male)|Elf_Female_Body)$/i.test(n.name));
  const primitive = model.meshes[node.mesh].primitives[0];
  const indices = model.accessors[primitive.indices];
  const positions = model.accessors[primitive.attributes.POSITION];
  const offset = (a) => model.bufferViews[a.bufferView].byteOffset + (a.byteOffset ?? 0);
  assert.equal(indices.componentType, 5123);
  assert.equal(positions.componentType, 5126);
  const neck = { Knight: 1.51, Wizard: 1.465, Scout: 1.435 }[role];
  const visible = (i) => {
    const at = offset(positions) + 12 * i;
    return Math.abs(bin.readFloatLE(at)) < 0.13 && bin.readFloatLE(at + 4) > neck;
  };
  const start = offset(indices);
  let count = 0;
  for (let i = 0; i < indices.count; i += 3) {
    const face = [0, 1, 2].map((j) => bin.readUInt16LE(start + 2 * (i + j)));
    if (face.every(visible)) {
      for (const vertex of face) bin.writeUInt16LE(vertex, start + 2 * count++);
    }
  }
  assert(count > 0 && count < indices.count);
  indices.count = count;
  delete indices.min;
  delete indices.max;
}
function dress(role, body, outfit, tint) {
  const base = readFileSync(`${models}/${body}.glb`);
  const end = 20 + base.readUInt32LE(12);
  const g = JSON.parse(base.subarray(20, end));
  const chunks = [base.subarray(end + 8)];
  maskBody(g, chunks[0], role);
  const dir = `${kit}/${role === "Wizard" ? "Legacy/" : ""}Exports/glTF (Godot-Unreal)/Outfits`;
  const clothes = JSON.parse(readFileSync(`${dir}/${outfit}.gltf`));
  const joints = (model) => model.skins[0].joints.map((j) => model.nodes[j].name);
  assert.deepEqual(joints(g), joints(clothes));
  function append(data) {
    const pad = Buffer.alloc((4 - (data.length % 4)) % 4);
    chunks.push(data, pad);
    g.buffers[0].byteLength += data.length + pad.length;
  }
  // Keep the outfit's skin weights and point each piece at the character's skeleton.
  const viewOffset = g.bufferViews.length,
    accessorOffset = g.accessors.length;
  for (const view of clothes.bufferViews) {
    view.byteOffset = (view.byteOffset ?? 0) + g.buffers[0].byteLength;
    g.bufferViews.push(view);
  }
  append(readFileSync(`${dir}/${clothes.buffers[0].uri}`));
  for (const accessor of clothes.accessors) {
    if (accessor.bufferView !== undefined) accessor.bufferView += viewOffset;
    if (accessor.sparse) {
      accessor.sparse.indices.bufferView += viewOffset;
      accessor.sparse.values.bufferView += viewOffset;
    }
    g.accessors.push(accessor);
  }
  const material = clothes.materials[0];
  const pbr = material.pbrMetallicRoughness;
  for (const slot of [material.normalTexture, pbr.baseColorTexture, pbr.metallicRoughnessTexture]) {
    const image = clothes.images[clothes.textures[slot.index].source];
    const bytes = texture(`${kit}/Exports/glTF (Godot-Unreal)/Outfits/${image.uri}`);
    slot.index = g.textures.length;
    g.textures.push({ source: g.images.length });
    g.images.push({ mimeType: "image/png", bufferView: g.bufferViews.length });
    g.bufferViews.push({
      buffer: 0,
      byteOffset: g.buffers[0].byteLength,
      byteLength: bytes.length,
    });
    append(bytes);
  }
  const plain = g.materials.push(material) - 1;
  const fabric = structuredClone(material);
  fabric.pbrMetallicRoughness.baseColorFactor = [...tint, 1];
  fabric.emissiveFactor = tint.map((v) => v * 0.055);
  const dyed = g.materials.push(fabric) - 1;
  for (const node of clothes.nodes) {
    if (node.mesh === undefined || node.name.endsWith("_Hood")) continue;
    if (role === "Scout" && /Pauldron|Kneepads/.test(node.name)) continue;
    const mesh = clothes.meshes[node.mesh];
    for (const p of mesh.primitives) {
      p.material = /_Body$|_Arms$/.test(node.name) ? dyed : plain;
      p.indices += accessorOffset;
      for (const attr in p.attributes) p.attributes[attr] += accessorOffset;
      for (const target of p.targets ?? []) for (const key in target) target[key] += accessorOffset;
    }
    if (mesh.weights) mesh.weights[0] = role === "Knight" ? 1 : 0;
    g.nodes[g.scenes[0].nodes[0]].children.push(g.nodes.length);
    g.nodes.push({ name: node.name, mesh: g.meshes.length, skin: 0 });
    g.meshes.push(mesh);
  }
  const json = Buffer.from(JSON.stringify(g));
  const padded = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 32)]);
  const bin = Buffer.concat(chunks);
  assert.equal(bin.length, g.buffers[0].byteLength);
  writeFileSync(
    `${models}/${role}.glb`,
    Buffer.concat([
      words(0x46546c67, 2, 28 + padded.length + bin.length, padded.length, 0x4e4f534a),
      padded,
      words(bin.length, 0x004e4942),
      bin,
    ]),
  );
}
dress("Knight", "Superhero_Male_FullBody", "Male_Ranger", [0.15, 0.29, 1]);
dress("Wizard", "Superhero_Female_FullBody", "Female_Peasant", [0.44, 0.1, 1]);
dress("Scout", "Elf_Female", "Female_Ranger", [0.28, 0.95, 0.52]);
