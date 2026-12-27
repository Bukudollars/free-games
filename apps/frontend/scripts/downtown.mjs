// Build from apps/frontend with node scripts/downtown.mjs and ImageMagick.

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const dir = "assets/downtown-city/Exports/glTF (Godot)";
const city = {
  asset: { version: "2.0" },
  scene: 0,
  scenes: [{ nodes: [] }],
  nodes: [],
  meshes: [],
  materials: [],
  textures: [],
  images: [],
  bufferViews: [],
  accessors: [],
  buffers: [{ byteLength: 0 }],
};
const chunks = [];
const buffer = city.buffers[0];
function append(bytes) {
  const padding = Buffer.alloc((4 - (bytes.length % 4)) % 4);
  chunks.push(bytes, padding);
  buffer.byteLength += bytes.length + padding.length;
}
// Share the kit's texture atlases between buildings and repeated street sections.
const textures = new Map();
function texture(uri) {
  if (textures.has(uri)) return textures.get(uri);
  const resolution = uri.includes("Asphalt") || uri.includes("Decals") ? 1024 : 512;
  const bytes = execFileSync(
    "convert",
    [`${dir}/${uri}`, "-resize", `${resolution}x${resolution}>`, "-strip", "png:-"],
    { maxBuffer: 6000000 },
  );
  const index = city.textures.length;
  city.textures.push({ source: city.images.length });
  city.images.push({ name: uri, mimeType: "image/png", bufferView: city.bufferViews.length });
  city.bufferViews.push({ buffer: 0, byteOffset: buffer.byteLength, byteLength: bytes.length });
  append(bytes);
  textures.set(uri, index);
  return index;
}
const materials = new Map();
function material(asset, index) {
  const m = asset.materials[index];
  if (materials.has(m.name)) return materials.get(m.name);
  const pbr = m.pbrMetallicRoughness;
  for (const slot of [m.normalTexture, pbr.baseColorTexture, pbr.metallicRoughnessTexture]) {
    if (slot) slot.index = texture(asset.images[asset.textures[slot.index].source].uri);
  }
  if (m.name.startsWith("MI_FakeInterior")) {
    m.emissiveTexture = pbr.baseColorTexture;
    m.emissiveFactor = [0.85, 0.62, 0.4];
  }
  if (m.name === "MI_StreetDecals") {
    m.alphaMode = "MASK";
    m.alphaCutoff = 0.3;
  }
  const result = city.materials.push(m) - 1;
  materials.set(m.name, result);
  return result;
}
function model(name) {
  const asset = JSON.parse(readFileSync(`${dir}/${name}.gltf`));
  assert.deepEqual(asset.nodes, [{ name: asset.nodes[0].name, mesh: 0 }]);
  const mesh = asset.meshes[0];
  const base = city.bufferViews.length;
  for (const view of asset.bufferViews) {
    view.byteOffset = (view.byteOffset ?? 0) + buffer.byteLength;
    city.bufferViews.push(view);
  }
  append(readFileSync(`${dir}/${asset.buffers[0].uri}`));
  for (const p of mesh.primitives) {
    p.indices += city.accessors.length;
    // The street uses vertex colors as blend masks, which Babylon treats as tint.
    if (name === "Street_2Lane") delete p.attributes.COLOR_0;
    for (const key of Object.keys(p.attributes)) p.attributes[key] += city.accessors.length;
    p.material = material(asset, p.material);
  }
  for (const accessor of asset.accessors) {
    accessor.bufferView += base;
    city.accessors.push(accessor);
  }
  const index = city.meshes.push(mesh) - 1;
  // Babylon converts glTF to a left-handed scene by reflecting X.
  return (x, y, z, scale = 1, angle = 0) => {
    city.scenes[0].nodes.push(city.nodes.length);
    city.nodes.push({
      name,
      mesh: index,
      translation: [-x, y, z],
      scale: Array.isArray(scale) ? scale : [scale, scale, scale],
      rotation: [0, Math.sin(angle / 2), 0, Math.cos(angle / 2)],
    });
  };
}
const street = model("Street_2Lane");
for (const x of [-6, 0, 6]) street(x, 0.15, 0, [1, 1, 1.18]);
const building = model("Building_Medium_2_001");
for (const x of [-9.38, 0, 9.38]) building(x, 0.15, x === 0 ? 5.3 : 5.39, 0.67, Math.PI);
const bollard = model("Prop_Bollard");
for (const x of [-6.65, -4.75, -2.85, 2.85, 4.75, 6.65]) bollard(x, 0.15, 3.98);
for (const x of [-6.65, 6.65]) bollard(x, 0.15, -4.95);
const planter = model("Prop_Planter_Single");
for (const x of [-5.4, 5.4]) planter(x, 0.15, 4.55, 0.59);
const drain = model("Prop_Drain");
for (const x of [-2.1, 2.1]) drain(x, 0.005, -3.29);
model("Prop_ManholeCover")(0.65, 0.008, -1.86);
model("Decal_Crosswalk")(-6.3, 0.16, 0, [0.55, 1, 1.14]);
function words(...values) {
  const b = Buffer.alloc(values.length * 4);
  for (const [index, value] of values.entries()) b.writeUInt32LE(value, index * 4);
  return b;
}
const json = Buffer.from(JSON.stringify(city));
const padded = Buffer.concat([json, Buffer.alloc((4 - (json.length % 4)) % 4, 32)]);
writeFileSync(
  "src/models/Downtown.glb",
  Buffer.concat([
    words(0x46546c67, 2, 28 + padded.length + buffer.byteLength),
    words(padded.length, 0x4e4f534a),
    padded,
    words(buffer.byteLength, 0x004e4942),
    ...chunks,
  ]),
);
