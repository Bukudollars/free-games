import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { Color3 } from "@babylonjs/core/Maths/math.color";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import type { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import type { Scene } from "@babylonjs/core/scene";
import type { Highlights } from "./board";
import type { Rules } from "./config";
import type { HexGrid } from "./hex-grid";

// One indexed mesh for the board, outlines and highlights. Only the color
// buffer changes on hover. A narrow band and a wider band share each edge.
export function gridMesh(
  scene: Scene,
  grid: HexGrid,
  palette: Rules["colors"],
  parent: TransformNode,
) {
  const positions: number[] = [],
    indices: number[] = [],
    colors: number[] = [];
  const radius = grid.radius;
  for (const tile of grid.tiles) {
    const { x, z } = grid.world(tile);
    for (const [inner, outer] of [
      [0, 0.18],
      [0.18, 0.92],
      [0.92, 0.98],
      [0.98, 1],
    ]) {
      const start = positions.length / 3;
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3;
        for (const r of [inner, outer]) {
          positions.push(
            x + radius * r * Math.sin(angle),
            grid.height(tile) + 0.045 * radius,
            z + radius * r * Math.cos(angle),
          );
          colors.push(0, 0, 0, 0);
        }
        const a = start + i * 2,
          b = start + ((i + 1) % 6) * 2;
        indices.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  }
  const surface = new Mesh("Hex board", scene);
  surface.parent = parent;
  const data = new VertexData();
  data.positions = positions;
  data.indices = indices;
  data.colors = colors;
  const normals: number[] = [];
  VertexData.ComputeNormals(positions, indices, normals);
  data.normals = normals;
  data.applyToMesh(surface, true);
  surface.hasVertexAlpha = true;
  surface.isPickable = false;
  const material = new StandardMaterial("Tile colors", scene);
  material.disableLighting = true;
  material.emissiveColor = Color3.White();
  material.backFaceCulling = false;
  surface.material = material;
  const cache = new Map<string, Color3>();
  let offset = 0;
  function band(hex: string, alpha: number) {
    let color = cache.get(hex);
    if (!color) {
      color = Color3.FromHexString(hex);
      cache.set(hex, color);
    }
    for (let i = 0; i < 12; i++) {
      colors[offset++] = color.r;
      colors[offset++] = color.g;
      colors[offset++] = color.b;
      colors[offset++] = alpha;
    }
  }
  return (
    { selected, hover, moves, dimMoves, targets, healing, path }: Highlights,
    board: HexGrid,
  ) => {
    offset = 0;
    for (const tile of board.tiles) {
      const step = path.includes(tile);
      const fill =
        healing && targets.includes(tile)
          ? palette.heal
          : tile === selected
            ? palette.selected
            : targets.includes(tile)
              ? palette.attack
              : step
                ? palette.path
                : moves.has(tile)
                  ? palette.move
                  : tile.blocked
                    ? palette.blocked
                    : null;
      const alpha =
        tile === selected || targets.includes(tile)
          ? 0.65
          : step
            ? 0.54
            : tile.blocked
              ? 0.75
              : fill
                ? dimMoves
                  ? 0.035
                  : 0.31
                : 0;
      // Keep open hexes visually distinct from the non-interactive paving.
      const base =
        fill ?? (tile.elevation > 1 ? "#758576" : tile.elevation ? "#506771" : "#303e55");
      band(step ? palette.hover : base, step || !fill ? 1 : alpha);
      band(base, fill ? alpha : 1);
      band(
        tile === hover ? palette.hover : (fill ?? palette.outline),
        tile === hover ? 1 : fill === palette.move && dimMoves ? 0.17 : fill ? 0.75 : 0,
      );
      band(tile === hover ? palette.hover : palette.outline, tile === hover ? 1 : 0.43);
    }
    surface.updateVerticesData("color", colors);
  };
}
