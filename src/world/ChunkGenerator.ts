import {
  CHUNK_SIZE,
  CELL_SIZE,
  CHUNK_WORLD_SIZE,
  CellType,
  SeededRandom,
  type ChunkCoord,
  type ChunkData,
  type BuildingData,
  type PropData,
  type CellTypeValue
} from './WorldGrid';
import { StreetGenerator } from './StreetGenerator';

export class ChunkGenerator {
  private streetGenerator: StreetGenerator;
  private rng: SeededRandom;

  constructor(seed: number = 12345) {
    this.streetGenerator = new StreetGenerator(seed);
    this.rng = new SeededRandom(seed);
  }

  generateChunk(coord: ChunkCoord): ChunkData {
    const cells = this.streetGenerator.generateStreetLayout(coord);
    const buildings = this.generateBuildings(coord, cells);
    const props = this.generateProps(coord, cells);

    // Mark building cells
    for (const building of buildings) {
      const startX = Math.floor(building.x / CELL_SIZE);
      const startZ = Math.floor(building.z / CELL_SIZE);
      const endX = Math.floor((building.x + building.width) / CELL_SIZE);
      const endZ = Math.floor((building.z + building.depth) / CELL_SIZE);

      for (let x = startX; x <= endX && x < CHUNK_SIZE; x++) {
        for (let z = startZ; z <= endZ && z < CHUNK_SIZE; z++) {
          if (x >= 0 && z >= 0) {
            cells[x][z] = CellType.BUILDING;
          }
        }
      }
    }

    return { coord, cells, buildings, props };
  }

  private generateBuildings(coord: ChunkCoord, cells: CellTypeValue[][]): BuildingData[] {
    const buildings: BuildingData[] = [];

    // Find buildable areas (grass cells not adjacent to streets)
    const buildable: boolean[][] = [];
    for (let x = 0; x < CHUNK_SIZE; x++) {
      buildable[x] = [];
      for (let z = 0; z < CHUNK_SIZE; z++) {
        buildable[x][z] = cells[x][z] === CellType.GRASS;
      }
    }

    // Try to place buildings
    for (let x = 0; x < CHUNK_SIZE; x += 2) {
      for (let z = 0; z < CHUNK_SIZE; z += 2) {
        if (!buildable[x][z]) continue;

        const globalX = coord.x * CHUNK_SIZE + x;
        const globalZ = coord.z * CHUNK_SIZE + z;

        // Random chance to place building
        if (this.rng.random(globalX, globalZ) > 0.4) continue;

        // Find max buildable size
        let maxWidth = 1;
        let maxDepth = 1;

        for (let w = 1; w <= 4 && x + w < CHUNK_SIZE; w++) {
          let canExpand = true;
          for (let d = 0; d < maxDepth && z + d < CHUNK_SIZE; d++) {
            if (!buildable[x + w][z + d]) {
              canExpand = false;
              break;
            }
          }
          if (canExpand) maxWidth = w + 1;
          else break;
        }

        for (let d = 1; d <= 4 && z + d < CHUNK_SIZE; d++) {
          let canExpand = true;
          for (let w = 0; w < maxWidth && x + w < CHUNK_SIZE; w++) {
            if (!buildable[x + w][z + d]) {
              canExpand = false;
              break;
            }
          }
          if (canExpand) maxDepth = d + 1;
          else break;
        }

        if (maxWidth < 2 || maxDepth < 2) continue;

        // Randomize actual size within max
        const width = this.rng.randomInt(globalX + 100, globalZ, 2, maxWidth + 1);
        const depth = this.rng.randomInt(globalX, globalZ + 100, 2, maxDepth + 1);
        const height = this.rng.randomInt(globalX + 200, globalZ + 200, 2, 5);

        // Mark cells as used
        for (let bx = x; bx < x + width && bx < CHUNK_SIZE; bx++) {
          for (let bz = z; bz < z + depth && bz < CHUNK_SIZE; bz++) {
            buildable[bx][bz] = false;
          }
        }

        // Determine building type and material
        const isCommercial = this.rng.random(globalX + 300, globalZ + 300) > 0.7;
        const materials: Array<'brick' | 'stone' | 'plaster'> = ['brick', 'stone', 'plaster'];
        const materialIdx = this.rng.randomInt(globalX + 400, globalZ + 400, 0, 3);

        buildings.push({
          x: x * CELL_SIZE,
          z: z * CELL_SIZE,
          width: width * CELL_SIZE,
          depth: depth * CELL_SIZE,
          height: height * 3, // 3 meters per floor
          type: isCommercial ? 'commercial' : 'residential',
          wallMaterial: materials[materialIdx]
        });
      }
    }

    return buildings;
  }

  private generateProps(coord: ChunkCoord, cells: CellTypeValue[][]): PropData[] {
    const props: PropData[] = [];
    const globalOffsetX = coord.x * CHUNK_SIZE;
    const globalOffsetZ = coord.z * CHUNK_SIZE;

    for (let x = 0; x < CHUNK_SIZE; x++) {
      for (let z = 0; z < CHUNK_SIZE; z++) {
        const globalX = globalOffsetX + x;
        const globalZ = globalOffsetZ + z;
        const cellType = cells[x][z];

        // Trees in grass areas - reduced density
        if (cellType === CellType.GRASS) {
          if (this.rng.random(globalX + 500, globalZ + 500) > 0.92) {
            props.push({
              x: x * CELL_SIZE + this.rng.randomFloat(globalX, globalZ, 0.5, 3.5),
              z: z * CELL_SIZE + this.rng.randomFloat(globalZ, globalX, 0.5, 3.5),
              type: 'tree',
              rotation: this.rng.randomFloat(globalX + 600, globalZ, 0, Math.PI * 2),
              scale: this.rng.randomFloat(globalX + 700, globalZ, 0.8, 1.3)
            });
          }
        }

        // Cars on streets - reduced density
        if (cellType === CellType.STREET) {
          if (this.rng.random(globalX + 800, globalZ + 800) > 0.98) {
            props.push({
              x: x * CELL_SIZE + CELL_SIZE / 2,
              z: z * CELL_SIZE + CELL_SIZE / 2,
              type: 'car',
              rotation: this.rng.random(globalX + 900, globalZ) > 0.5 ? 0 : Math.PI / 2,
              scale: 1
            });
          }
        }

        // Props in alleys
        if (cellType === CellType.ALLEY) {
          const r = this.rng.random(globalX + 1000, globalZ + 1000);
          if (r > 0.85) {
            props.push({
              x: x * CELL_SIZE + this.rng.randomFloat(globalX + 1100, globalZ, 0.5, 3.5),
              z: z * CELL_SIZE + this.rng.randomFloat(globalZ + 1100, globalX, 0.5, 3.5),
              type: r > 0.93 ? 'dumpster' : 'trashcan',
              rotation: this.rng.randomFloat(globalX + 1200, globalZ, 0, Math.PI * 2),
              scale: 1
            });
          } else if (r > 0.75) {
            props.push({
              x: x * CELL_SIZE + this.rng.randomFloat(globalX + 1300, globalZ, 0.5, 3.5),
              z: z * CELL_SIZE + this.rng.randomFloat(globalZ + 1300, globalX, 0.5, 3.5),
              type: 'box',
              rotation: this.rng.randomFloat(globalX + 1400, globalZ, 0, Math.PI * 2),
              scale: this.rng.randomFloat(globalX + 1500, globalZ, 0.6, 1.2)
            });
          }
        }

        // Sidewalk props
        if (cellType === CellType.SIDEWALK) {
          const r = this.rng.random(globalX + 2000, globalZ + 2000);
          if (r > 0.97) {
            props.push({
              x: x * CELL_SIZE + CELL_SIZE / 2,
              z: z * CELL_SIZE + CELL_SIZE / 2,
              type: 'lamppost',
              rotation: 0,
              scale: 1
            });
          } else if (r > 0.95) {
            props.push({
              x: x * CELL_SIZE + CELL_SIZE / 2,
              z: z * CELL_SIZE + CELL_SIZE / 2,
              type: 'bench',
              rotation: this.rng.random(globalX + 2100, globalZ) > 0.5 ? 0 : Math.PI / 2,
              scale: 1
            });
          } else if (r > 0.93) {
            props.push({
              x: x * CELL_SIZE + CELL_SIZE / 2,
              z: z * CELL_SIZE + CELL_SIZE / 2,
              type: 'hydrant',
              rotation: 0,
              scale: 1
            });
          }
        }
      }
    }

    // Add fences around yards (grass areas adjacent to sidewalks)
    for (let x = 0; x < CHUNK_SIZE; x++) {
      for (let z = 0; z < CHUNK_SIZE; z++) {
        if (cells[x][z] !== CellType.GRASS) continue;

        const globalX = globalOffsetX + x;
        const globalZ = globalOffsetZ + z;

        // Check if should have fence - reduced density
        if (this.rng.random(globalX + 3000, globalZ + 3000) > 0.1) continue;

        // Check neighbors for sidewalk
        if (x < CHUNK_SIZE - 1 && cells[x + 1][z] === CellType.SIDEWALK) {
          props.push({
            x: (x + 1) * CELL_SIZE,
            z: z * CELL_SIZE + CELL_SIZE / 2,
            type: 'fence',
            rotation: Math.PI / 2,
            scale: 1
          });
        }
        if (z < CHUNK_SIZE - 1 && cells[x][z + 1] === CellType.SIDEWALK) {
          props.push({
            x: x * CELL_SIZE + CELL_SIZE / 2,
            z: (z + 1) * CELL_SIZE,
            type: 'fence',
            rotation: 0,
            scale: 1
          });
        }
      }
    }

    return props;
  }
}
