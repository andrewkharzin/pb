import type { ProjectMap } from "./map";

/* Детерминированная раскладка карты: районы — сетка, узлы — внутри района. */

export const MAP_NODE_W = 184;
export const MAP_NODE_H = 50;

const DISTRICT_PAD = 14;
const DISTRICT_HEADER = 44;
const NODE_GAP_X = 12;
const NODE_GAP_Y = 10;
const DISTRICT_GAP = 26;
const CANVAS_PAD = 24;
const DISTRICT_W = DISTRICT_PAD * 2 + MAP_NODE_W * 2 + NODE_GAP_X;

export type MapNodeLayout = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type MapDistrictLayout = {
  x: number;
  y: number;
  width: number;
  height: number;
  nodeIds: string[];
};

export type MapLayout = {
  width: number;
  height: number;
  districts: Record<string, MapDistrictLayout>;
  nodes: Record<string, MapNodeLayout>;
};

export function layoutProjectMap(map: ProjectMap): MapLayout {
  const districts = map.districts;
  const columns = districts.length <= 1 ? 1 : districts.length <= 6 ? 2 : 3;

  const grouped = new Map<string, ProjectMap["nodes"]>();
  for (const district of districts) grouped.set(district.id, []);
  for (const node of map.nodes) {
    const list = grouped.get(node.districtId);
    if (list) list.push(node);
  }

  const sizes = new Map<string, { width: number; height: number }>();
  for (const district of districts) {
    const count = grouped.get(district.id)?.length ?? 0;
    const rows = Math.max(1, Math.ceil(count / 2));
    sizes.set(district.id, {
      width: DISTRICT_W,
      height:
        DISTRICT_HEADER +
        rows * MAP_NODE_H +
        (rows - 1) * NODE_GAP_Y +
        DISTRICT_PAD * 2,
    });
  }

  const rowCount = Math.ceil(districts.length / columns);
  const rowHeights: number[] = [];
  for (let row = 0; row < rowCount; row++) {
    let max = 0;
    for (let col = 0; col < columns; col++) {
      const district = districts[row * columns + col];
      if (!district) continue;
      max = Math.max(max, sizes.get(district.id)?.height ?? 0);
    }
    rowHeights.push(max);
  }

  const districtLayouts: Record<string, MapDistrictLayout> = {};
  const nodeLayouts: Record<string, MapNodeLayout> = {};

  districts.forEach((district, index) => {
    const row = Math.floor(index / columns);
    const col = index % columns;
    const size = sizes.get(district.id) ?? { width: DISTRICT_W, height: 140 };
    let y = CANVAS_PAD;
    for (let previous = 0; previous < row; previous++) {
      y += rowHeights[previous] + DISTRICT_GAP;
    }
    const x = CANVAS_PAD + col * (DISTRICT_W + DISTRICT_GAP);

    const districtNodes = grouped.get(district.id) ?? [];
    districtLayouts[district.id] = {
      x,
      y,
      width: size.width,
      height: size.height,
      nodeIds: districtNodes.map((node) => node.id),
    };

    districtNodes.forEach((node, nodeIndex) => {
      const nodeCol = nodeIndex % 2;
      const nodeRow = Math.floor(nodeIndex / 2);
      nodeLayouts[node.id] = {
        x:
          x +
          DISTRICT_PAD +
          nodeCol * (MAP_NODE_W + NODE_GAP_X) +
          MAP_NODE_W / 2,
        y:
          y +
          DISTRICT_HEADER +
          DISTRICT_PAD +
          nodeRow * (MAP_NODE_H + NODE_GAP_Y) +
          MAP_NODE_H / 2,
        width: MAP_NODE_W,
        height: MAP_NODE_H,
      };
    });
  });

  const width =
    CANVAS_PAD * 2 + columns * DISTRICT_W + Math.max(0, columns - 1) * DISTRICT_GAP;
  const height =
    CANVAS_PAD * 2 +
    rowHeights.reduce((sum, value) => sum + value, 0) +
    Math.max(0, rowCount - 1) * DISTRICT_GAP;

  return {
    width: Math.max(width, 420),
    height: Math.max(height, 260),
    districts: districtLayouts,
    nodes: nodeLayouts,
  };
}
