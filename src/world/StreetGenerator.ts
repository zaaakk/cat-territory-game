import {
  CHUNK_SIZE,
  CellType,
  SeededRandom,
  type ChunkCoord,
  type CellTypeValue
} from './WorldGrid';

const MAIN_STREET_INTERVAL = 12; // Main streets every 12 cells
const SIDE_STREET_INTERVAL = 6;  // Side streets every 6 cells

export class StreetGenerator {
  private rng: SeededRandom;

  constructor(seed: number) {
    this.rng = new SeededRandom(seed);
  }

  generateStreetLayout(chunk: ChunkCoord): CellTypeValue[][] {
    const cells: CellTypeValue[][] = [];

    // Initialize all cells as grass
    for (let x = 0; x < CHUNK_SIZE; x++) {
      cells[x] = [];
      for (let z = 0; z < CHUNK_SIZE; z++) {
        cells[x][z] = CellType.GRASS;
      }
    }

    // Calculate global cell positions
    const globalOffsetX = chunk.x * CHUNK_SIZE;
    const globalOffsetZ = chunk.z * CHUNK_SIZE;

    // Generate street grid
    for (let x = 0; x < CHUNK_SIZE; x++) {
      for (let z = 0; z < CHUNK_SIZE; z++) {
        const globalX = globalOffsetX + x;
        const globalZ = globalOffsetZ + z;

        // Main streets (wider)
        const isMainStreetX = Math.abs(globalX % MAIN_STREET_INTERVAL) <= 1;
        const isMainStreetZ = Math.abs(globalZ % MAIN_STREET_INTERVAL) <= 1;

        // Side streets (narrower, with some randomness)
        const sideStreetSeedX = Math.floor(globalX / SIDE_STREET_INTERVAL);
        const sideStreetSeedZ = Math.floor(globalZ / SIDE_STREET_INTERVAL);
        const hasSideStreetX = this.rng.random(sideStreetSeedX, 0) > 0.3;
        const hasSideStreetZ = this.rng.random(0, sideStreetSeedZ) > 0.3;
        const isSideStreetX = hasSideStreetX && globalX % SIDE_STREET_INTERVAL === 0;
        const isSideStreetZ = hasSideStreetZ && globalZ % SIDE_STREET_INTERVAL === 0;

        if (isMainStreetX || isMainStreetZ) {
          cells[x][z] = CellType.STREET;
        } else if (isSideStreetX || isSideStreetZ) {
          cells[x][z] = CellType.STREET;
        }
      }
    }

    // Add sidewalks adjacent to streets
    for (let x = 0; x < CHUNK_SIZE; x++) {
      for (let z = 0; z < CHUNK_SIZE; z++) {
        if (cells[x][z] === CellType.GRASS) {
          // Check if adjacent to street
          const neighbors = [
            x > 0 ? cells[x - 1][z] : this.getCellTypeAt(chunk, x - 1, z),
            x < CHUNK_SIZE - 1 ? cells[x + 1][z] : this.getCellTypeAt(chunk, x + 1, z),
            z > 0 ? cells[x][z - 1] : this.getCellTypeAt(chunk, x, z - 1),
            z < CHUNK_SIZE - 1 ? cells[x][z + 1] : this.getCellTypeAt(chunk, x, z + 1)
          ];

          if (neighbors.includes(CellType.STREET)) {
            cells[x][z] = CellType.SIDEWALK;
          }
        }
      }
    }

    // Add alleys behind buildings (in the middle of blocks)
    for (let x = 0; x < CHUNK_SIZE; x++) {
      for (let z = 0; z < CHUNK_SIZE; z++) {
        const globalX = globalOffsetX + x;
        const globalZ = globalOffsetZ + z;

        // Alleys run parallel to main streets, in the middle of blocks
        const distFromMainX = globalX % MAIN_STREET_INTERVAL;
        const distFromMainZ = globalZ % MAIN_STREET_INTERVAL;

        const isAlleyX = distFromMainX === Math.floor(MAIN_STREET_INTERVAL / 2);
        const isAlleyZ = distFromMainZ === Math.floor(MAIN_STREET_INTERVAL / 2);

        if ((isAlleyX || isAlleyZ) && cells[x][z] === CellType.GRASS) {
          // Only place alley if random check passes
          if (this.rng.random(globalX + 1000, globalZ + 1000) > 0.4) {
            cells[x][z] = CellType.ALLEY;
          }
        }
      }
    }

    return cells;
  }

  // Helper to get cell type at global position (for checking across chunk boundaries)
  private getCellTypeAt(currentChunk: ChunkCoord, localX: number, localZ: number): CellTypeValue {
    const globalX = currentChunk.x * CHUNK_SIZE + localX;
    const globalZ = currentChunk.z * CHUNK_SIZE + localZ;

    const isMainStreetX = Math.abs(globalX % MAIN_STREET_INTERVAL) <= 1;
    const isMainStreetZ = Math.abs(globalZ % MAIN_STREET_INTERVAL) <= 1;

    if (isMainStreetX || isMainStreetZ) {
      return CellType.STREET;
    }

    return CellType.GRASS;
  }
}
