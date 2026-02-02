import * as THREE from 'three';
import { TerritoryGrid, TERRITORY_MAX_INTENSITY } from '../territory/TerritoryGrid';
import { CELL_SIZE } from '../world/WorldGrid';

export class Minimap {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private size: number;
  private scale: number = 2; // pixels per meter

  private playerPos = new THREE.Vector3();
  private playerRotation = 0;
  private aiPositions: THREE.Vector3[] = [];

  private ownerColors = new Map<number, string>([
    [1, '#ff8c00'], // Player - orange
    [2, '#3366ff']  // AI - blue
  ]);

  constructor(size: number = 180) {
    this.size = size;

    // Create canvas
    this.canvas = document.createElement('canvas');
    this.canvas.width = size;
    this.canvas.height = size;
    this.canvas.style.position = 'fixed';
    this.canvas.style.top = '20px';
    this.canvas.style.right = '20px';
    this.canvas.style.borderRadius = '10px';
    this.canvas.style.border = '2px solid rgba(255,255,255,0.3)';
    this.canvas.style.backgroundColor = 'rgba(0,0,0,0.5)';
    this.canvas.style.pointerEvents = 'none';

    this.ctx = this.canvas.getContext('2d')!;

    document.body.appendChild(this.canvas);
  }

  setPlayerPosition(position: THREE.Vector3, rotation: number): void {
    this.playerPos.copy(position);
    this.playerRotation = rotation;
  }

  setAIPositions(positions: THREE.Vector3[]): void {
    this.aiPositions = positions.map(p => p.clone());
  }

  update(territoryGrid: TerritoryGrid): void {
    const ctx = this.ctx;
    const size = this.size;
    const halfSize = size / 2;

    // Clear
    ctx.fillStyle = 'rgba(20, 30, 20, 0.9)';
    ctx.fillRect(0, 0, size, size);

    // Draw territory
    const viewRadius = halfSize / this.scale;
    const cells = territoryGrid.getAllCells();

    for (const [key, cell] of cells) {
      if (cell.owner === 0 || cell.intensity <= 0) continue;

      const [cellX, cellZ] = key.split(',').map(Number);
      const worldX = cellX * CELL_SIZE + CELL_SIZE / 2;
      const worldZ = cellZ * CELL_SIZE + CELL_SIZE / 2;

      // Relative to player
      const relX = worldX - this.playerPos.x;
      const relZ = worldZ - this.playerPos.z;

      // Skip if out of view
      if (Math.abs(relX) > viewRadius || Math.abs(relZ) > viewRadius) continue;

      // Screen position (centered on player)
      const screenX = halfSize + relX * this.scale;
      const screenY = halfSize + relZ * this.scale;

      // Draw territory cell
      const color = this.ownerColors.get(cell.owner) || '#ffffff';
      const alpha = cell.intensity / TERRITORY_MAX_INTENSITY;
      ctx.fillStyle = this.hexToRgba(color, alpha * 0.8);
      ctx.fillRect(
        screenX - CELL_SIZE * this.scale / 2,
        screenY - CELL_SIZE * this.scale / 2,
        CELL_SIZE * this.scale,
        CELL_SIZE * this.scale
      );
    }

    // Draw grid lines (subtle)
    ctx.strokeStyle = 'rgba(100, 100, 100, 0.2)';
    ctx.lineWidth = 1;
    const gridSize = 20; // meters
    const gridPixels = gridSize * this.scale;

    const offsetX = (this.playerPos.x % gridSize) * this.scale;
    const offsetZ = (this.playerPos.z % gridSize) * this.scale;

    for (let x = -size; x < size * 2; x += gridPixels) {
      ctx.beginPath();
      ctx.moveTo(x - offsetX, 0);
      ctx.lineTo(x - offsetX, size);
      ctx.stroke();
    }
    for (let y = -size; y < size * 2; y += gridPixels) {
      ctx.beginPath();
      ctx.moveTo(0, y - offsetZ);
      ctx.lineTo(size, y - offsetZ);
      ctx.stroke();
    }

    // Draw AI cats
    for (const aiPos of this.aiPositions) {
      const relX = aiPos.x - this.playerPos.x;
      const relZ = aiPos.z - this.playerPos.z;

      if (Math.abs(relX) > viewRadius || Math.abs(relZ) > viewRadius) continue;

      const screenX = halfSize + relX * this.scale;
      const screenY = halfSize + relZ * this.scale;

      // AI cat dot
      ctx.fillStyle = '#3366ff';
      ctx.beginPath();
      ctx.arc(screenX, screenY, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Draw player (triangle showing direction)
    ctx.save();
    ctx.translate(halfSize, halfSize);
    ctx.rotate(this.playerRotation);

    ctx.fillStyle = '#ff8c00';
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(5, 6);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.restore();

    // Draw border
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, size - 2, size - 2);

    // Draw compass directions
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.font = '10px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('N', halfSize, 12);
    ctx.fillText('S', halfSize, size - 4);
    ctx.fillText('W', 8, halfSize + 3);
    ctx.fillText('E', size - 8, halfSize + 3);
  }

  private hexToRgba(hex: string, alpha: number): string {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  dispose(): void {
    this.canvas.remove();
  }
}
