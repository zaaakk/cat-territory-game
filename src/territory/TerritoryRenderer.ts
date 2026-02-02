import * as THREE from 'three';
import { CELL_SIZE } from '../world/WorldGrid';
import { TerritoryGrid, TERRITORY_MAX_INTENSITY } from './TerritoryGrid';

export class TerritoryRenderer {
  private scene: THREE.Scene;
  private ownerColors: Map<number, THREE.Color>;
  private territoryMesh: THREE.InstancedMesh | null = null;
  private maxInstances = 500;
  private dummy = new THREE.Object3D();

  constructor(scene: THREE.Scene, ownerColors: Map<number, THREE.Color>) {
    this.scene = scene;
    this.ownerColors = ownerColors;
    this.createTerritoryMesh();
  }

  private createTerritoryMesh(): void {
    const geometry = new THREE.PlaneGeometry(CELL_SIZE * 0.95, CELL_SIZE * 0.95);
    geometry.rotateX(-Math.PI / 2);

    const material = new THREE.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide
    });

    this.territoryMesh = new THREE.InstancedMesh(geometry, material, this.maxInstances);
    this.territoryMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.territoryMesh.position.y = 0.02;
    this.territoryMesh.count = 0;

    // Enable per-instance colors
    const colors = new Float32Array(this.maxInstances * 3);
    this.territoryMesh.instanceColor = new THREE.InstancedBufferAttribute(colors, 3);

    this.scene.add(this.territoryMesh);
  }

  update(grid: TerritoryGrid): void {
    if (!this.territoryMesh) return;

    const cells = grid.getAllCells();
    let instanceIndex = 0;

    for (const [key, cell] of cells) {
      if (cell.owner === 0 || cell.intensity <= 0) continue;
      if (instanceIndex >= this.maxInstances) break;

      const [cellX, cellZ] = key.split(',').map(Number);

      // Position
      this.dummy.position.set(
        cellX * CELL_SIZE + CELL_SIZE / 2,
        0,
        cellZ * CELL_SIZE + CELL_SIZE / 2
      );
      this.dummy.updateMatrix();
      this.territoryMesh.setMatrixAt(instanceIndex, this.dummy.matrix);

      // Color with alpha based on intensity
      const color = this.ownerColors.get(cell.owner) || new THREE.Color(0xffffff);
      const alpha = (cell.intensity / TERRITORY_MAX_INTENSITY) * 0.5;

      // Blend color with white based on intensity for glow effect
      const blendedColor = color.clone();
      blendedColor.lerp(new THREE.Color(0xffffff), 0.2);

      this.territoryMesh.setColorAt(instanceIndex, blendedColor);

      instanceIndex++;
    }

    this.territoryMesh.count = instanceIndex;
    this.territoryMesh.instanceMatrix.needsUpdate = true;
    if (this.territoryMesh.instanceColor) {
      this.territoryMesh.instanceColor.needsUpdate = true;
    }

    // Update material opacity based on average intensity
    (this.territoryMesh.material as THREE.MeshBasicMaterial).opacity = 0.4;
  }
}
