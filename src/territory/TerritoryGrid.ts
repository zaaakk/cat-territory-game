import { CELL_SIZE } from '../world/WorldGrid';

export interface TerritoryCell {
  owner: number; // 0 = neutral, 1 = player, 2 = AI, etc.
  intensity: number; // 0-100, decays over time
  lastMarked: number; // timestamp
}

export const TERRITORY_DECAY_RATE = 2; // intensity per second
export const TERRITORY_SPRAY_RADIUS = 2; // meters
export const TERRITORY_SPRAY_INTENSITY = 50;
export const TERRITORY_MAX_INTENSITY = 100;
export const TERRITORY_CONTEST_DAMAGE = 30;

export class TerritoryGrid {
  private cells = new Map<string, TerritoryCell>();

  private cellKey(worldX: number, worldZ: number): string {
    const cellX = Math.floor(worldX / CELL_SIZE);
    const cellZ = Math.floor(worldZ / CELL_SIZE);
    return `${cellX},${cellZ}`;
  }

  private getCellsInRadius(worldX: number, worldZ: number, radius: number): string[] {
    const keys: string[] = [];
    const radiusCells = Math.ceil(radius / CELL_SIZE);
    const centerCellX = Math.floor(worldX / CELL_SIZE);
    const centerCellZ = Math.floor(worldZ / CELL_SIZE);

    for (let dx = -radiusCells; dx <= radiusCells; dx++) {
      for (let dz = -radiusCells; dz <= radiusCells; dz++) {
        const cellWorldX = (centerCellX + dx) * CELL_SIZE + CELL_SIZE / 2;
        const cellWorldZ = (centerCellZ + dz) * CELL_SIZE + CELL_SIZE / 2;
        const dist = Math.sqrt(
          Math.pow(cellWorldX - worldX, 2) +
          Math.pow(cellWorldZ - worldZ, 2)
        );

        if (dist <= radius) {
          keys.push(`${centerCellX + dx},${centerCellZ + dz}`);
        }
      }
    }

    return keys;
  }

  spray(worldX: number, worldZ: number, ownerId: number): void {
    const now = Date.now();
    const keys = this.getCellsInRadius(worldX, worldZ, TERRITORY_SPRAY_RADIUS);

    for (const key of keys) {
      let cell = this.cells.get(key);

      if (!cell) {
        // New cell - claim it
        cell = {
          owner: ownerId,
          intensity: TERRITORY_SPRAY_INTENSITY,
          lastMarked: now
        };
        this.cells.set(key, cell);
      } else if (cell.owner === ownerId) {
        // Reinforce own territory
        cell.intensity = Math.min(TERRITORY_MAX_INTENSITY, cell.intensity + TERRITORY_SPRAY_INTENSITY);
        cell.lastMarked = now;
      } else if (cell.owner === 0) {
        // Claim neutral territory
        cell.owner = ownerId;
        cell.intensity = TERRITORY_SPRAY_INTENSITY;
        cell.lastMarked = now;
      } else {
        // Contest enemy territory
        cell.intensity -= TERRITORY_CONTEST_DAMAGE;
        if (cell.intensity <= 0) {
          // Flip ownership
          cell.owner = ownerId;
          cell.intensity = Math.abs(cell.intensity) + 10;
        }
        cell.lastMarked = now;
      }
    }
  }

  update(deltaTime: number): void {
    const now = Date.now();

    for (const [, cell] of this.cells) {
      // Decay intensity over time
      const timeSinceMarked = (now - cell.lastMarked) / 1000;
      if (timeSinceMarked > 5) { // Start decay after 5 seconds
        cell.intensity -= TERRITORY_DECAY_RATE * deltaTime;

        if (cell.intensity <= 0) {
          // Territory becomes neutral
          cell.owner = 0;
          cell.intensity = 0;
        }
      }
    }
  }

  getCell(worldX: number, worldZ: number): TerritoryCell | null {
    return this.cells.get(this.cellKey(worldX, worldZ)) || null;
  }

  getCellAtGrid(cellX: number, cellZ: number): TerritoryCell | null {
    return this.cells.get(`${cellX},${cellZ}`) || null;
  }

  getAllCells(): Map<string, TerritoryCell> {
    return this.cells;
  }

  getTerritoryCounts(): Map<number, number> {
    const counts = new Map<number, number>();

    for (const cell of this.cells.values()) {
      if (cell.owner !== 0 && cell.intensity > 0) {
        counts.set(cell.owner, (counts.get(cell.owner) || 0) + 1);
      }
    }

    return counts;
  }
}
