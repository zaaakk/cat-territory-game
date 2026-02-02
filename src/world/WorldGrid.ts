export const CHUNK_SIZE = 16; // 16x16 cells per chunk
export const CELL_SIZE = 4;  // 4 meters per cell
export const CHUNK_WORLD_SIZE = CHUNK_SIZE * CELL_SIZE; // 64 meters

export interface ChunkCoord {
  x: number;
  z: number;
}

export interface CellCoord {
  x: number;
  z: number;
}

// Seeded random number generator
export class SeededRandom {
  private seed: number;

  constructor(seed: number) {
    this.seed = seed;
  }

  // Simple hash function for seed mixing
  private hash(x: number, z: number): number {
    let h = this.seed;
    h ^= x * 374761393;
    h ^= z * 668265263;
    h = Math.imul(h ^ (h >>> 15), 2246822519);
    h = Math.imul(h ^ (h >>> 13), 3266489917);
    return (h ^ (h >>> 16)) >>> 0;
  }

  // Get random value for a specific position
  random(x: number, z: number): number {
    return this.hash(x, z) / 4294967296;
  }

  // Get random int in range [min, max)
  randomInt(x: number, z: number, min: number, max: number): number {
    return Math.floor(this.random(x, z) * (max - min)) + min;
  }

  // Get random float in range [min, max)
  randomFloat(x: number, z: number, min: number, max: number): number {
    return this.random(x, z) * (max - min) + min;
  }
}

export const CellType = {
  GRASS: 0,
  STREET: 1,
  SIDEWALK: 2,
  BUILDING: 3,
  ALLEY: 4
} as const;

export type CellTypeValue = typeof CellType[keyof typeof CellType];

export interface ChunkData {
  coord: ChunkCoord;
  cells: CellTypeValue[][];
  buildings: BuildingData[];
  props: PropData[];
}

export interface BuildingData {
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  type: 'residential' | 'commercial';
  wallMaterial: 'brick' | 'stone' | 'plaster';
}

export interface PropData {
  x: number;
  z: number;
  type: string;
  rotation: number;
  scale: number;
}

// Convert world position to chunk coordinate
export function worldToChunk(worldX: number, worldZ: number): ChunkCoord {
  return {
    x: Math.floor(worldX / CHUNK_WORLD_SIZE),
    z: Math.floor(worldZ / CHUNK_WORLD_SIZE)
  };
}

// Convert world position to cell coordinate within chunk
export function worldToCell(worldX: number, worldZ: number): CellCoord {
  const chunkX = Math.floor(worldX / CHUNK_WORLD_SIZE);
  const chunkZ = Math.floor(worldZ / CHUNK_WORLD_SIZE);
  return {
    x: Math.floor((worldX - chunkX * CHUNK_WORLD_SIZE) / CELL_SIZE),
    z: Math.floor((worldZ - chunkZ * CHUNK_WORLD_SIZE) / CELL_SIZE)
  };
}

// Get chunk key for Map storage
export function chunkKey(coord: ChunkCoord): string {
  return `${coord.x},${coord.z}`;
}

// Get world position from chunk and cell coordinates
export function cellToWorld(chunk: ChunkCoord, cell: CellCoord): { x: number; z: number } {
  return {
    x: chunk.x * CHUNK_WORLD_SIZE + cell.x * CELL_SIZE + CELL_SIZE / 2,
    z: chunk.z * CHUNK_WORLD_SIZE + cell.z * CELL_SIZE + CELL_SIZE / 2
  };
}
