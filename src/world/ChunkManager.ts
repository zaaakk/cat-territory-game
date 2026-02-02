import * as THREE from 'three';
import {
  CHUNK_SIZE,
  CELL_SIZE,
  CHUNK_WORLD_SIZE,
  CellType,
  chunkKey,
  worldToChunk,
  type ChunkCoord,
  type ChunkData,
  type CellTypeValue
} from './WorldGrid';
import { ChunkGenerator } from './ChunkGenerator';
import { BuildingGenerator } from '../buildings/BuildingGenerator';
import { PropGeometries } from '../props/PropGeometries';

const RENDER_DISTANCE = 2; // Reduced for performance

// Load textures
const textureLoader = new THREE.TextureLoader();

const asphaltTexture = textureLoader.load('/textures/asphalt.jpg');
asphaltTexture.wrapS = THREE.RepeatWrapping;
asphaltTexture.wrapT = THREE.RepeatWrapping;
asphaltTexture.repeat.set(1, 1);
asphaltTexture.colorSpace = THREE.SRGBColorSpace;

const grassTexture = textureLoader.load('/textures/grass.jpg');
grassTexture.wrapS = THREE.RepeatWrapping;
grassTexture.wrapT = THREE.RepeatWrapping;
grassTexture.repeat.set(2, 2);
grassTexture.colorSpace = THREE.SRGBColorSpace;

const sidewalkTexture = textureLoader.load('/textures/road.jpg');
sidewalkTexture.wrapS = THREE.RepeatWrapping;
sidewalkTexture.wrapT = THREE.RepeatWrapping;
sidewalkTexture.repeat.set(1, 1);
sidewalkTexture.colorSpace = THREE.SRGBColorSpace;

export class ChunkManager {
  private scene: THREE.Scene;
  private generator: ChunkGenerator;
  private buildingGenerator: BuildingGenerator;
  private loadedChunks = new Map<string, ChunkData>();
  private chunkMeshes = new Map<string, THREE.Group>();
  private lastPlayerChunk: ChunkCoord = { x: 0, z: 0 };

  // Ground materials (cached) - using real textures
  private groundMaterials = {
    grass: new THREE.MeshBasicMaterial({ map: grassTexture }),
    street: new THREE.MeshBasicMaterial({ map: asphaltTexture }),
    sidewalk: new THREE.MeshBasicMaterial({ map: sidewalkTexture }),
    alley: new THREE.MeshBasicMaterial({ color: 0x555555 })
  };

  constructor(scene: THREE.Scene, seed: number = 12345) {
    this.scene = scene;
    this.generator = new ChunkGenerator(seed);
    this.buildingGenerator = new BuildingGenerator();
  }

  update(playerPosition: THREE.Vector3): void {
    const playerChunk = worldToChunk(playerPosition.x, playerPosition.z);

    // Only update if player moved to different chunk
    if (playerChunk.x === this.lastPlayerChunk.x && playerChunk.z === this.lastPlayerChunk.z) {
      return;
    }

    this.lastPlayerChunk = playerChunk;

    // Determine which chunks should be loaded
    const chunksToLoad = new Set<string>();
    for (let dx = -RENDER_DISTANCE; dx <= RENDER_DISTANCE; dx++) {
      for (let dz = -RENDER_DISTANCE; dz <= RENDER_DISTANCE; dz++) {
        const coord = { x: playerChunk.x + dx, z: playerChunk.z + dz };
        chunksToLoad.add(chunkKey(coord));
      }
    }

    // Unload chunks that are too far
    for (const [key, meshGroup] of this.chunkMeshes) {
      if (!chunksToLoad.has(key)) {
        this.scene.remove(meshGroup);
        this.chunkMeshes.delete(key);
        this.loadedChunks.delete(key);
      }
    }

    // Load new chunks
    for (const key of chunksToLoad) {
      if (!this.loadedChunks.has(key)) {
        const [x, z] = key.split(',').map(Number);
        this.loadChunk({ x, z });
      }
    }
  }

  private loadChunk(coord: ChunkCoord): void {
    const key = chunkKey(coord);
    const chunkData = this.generator.generateChunk(coord);
    this.loadedChunks.set(key, chunkData);

    const chunkGroup = new THREE.Group();
    chunkGroup.name = `chunk_${key}`;

    const chunkOffset = new THREE.Vector3(
      coord.x * CHUNK_WORLD_SIZE,
      0,
      coord.z * CHUNK_WORLD_SIZE
    );

    // Create ground mesh
    this.createGroundMesh(chunkData, chunkOffset, chunkGroup);

    // Create buildings
    for (const building of chunkData.buildings) {
      const buildingMesh = this.buildingGenerator.generateBuilding(building, chunkOffset);
      chunkGroup.add(buildingMesh);
    }

    // Create props
    for (const prop of chunkData.props) {
      const propMesh = PropGeometries.create(prop.type);
      propMesh.position.set(
        prop.x + chunkOffset.x,
        0,
        prop.z + chunkOffset.z
      );
      propMesh.rotation.y = prop.rotation;
      propMesh.scale.setScalar(prop.scale);
      chunkGroup.add(propMesh);
    }

    this.scene.add(chunkGroup);
    this.chunkMeshes.set(key, chunkGroup);
  }

  private createGroundMesh(chunkData: ChunkData, chunkOffset: THREE.Vector3, parent: THREE.Group): void {
    // Create separate geometry for each ground type
    const groundTypes = new Map<CellTypeValue, THREE.Vector3[]>();

    for (let x = 0; x < CHUNK_SIZE; x++) {
      for (let z = 0; z < CHUNK_SIZE; z++) {
        const cellType = chunkData.cells[x][z];
        if (cellType === CellType.BUILDING) continue;

        if (!groundTypes.has(cellType)) {
          groundTypes.set(cellType, []);
        }

        groundTypes.get(cellType)!.push(new THREE.Vector3(
          x * CELL_SIZE + chunkOffset.x,
          0,
          z * CELL_SIZE + chunkOffset.z
        ));
      }
    }

    // Create merged mesh for each ground type
    for (const [cellType, positions] of groundTypes) {
      const material = this.getMaterialForCellType(cellType);
      const geometry = new THREE.PlaneGeometry(CELL_SIZE, CELL_SIZE);
      geometry.rotateX(-Math.PI / 2);

      const instancedMesh = new THREE.InstancedMesh(geometry, material, positions.length);
      instancedMesh.receiveShadow = true;

      const matrix = new THREE.Matrix4();
      for (let i = 0; i < positions.length; i++) {
        matrix.setPosition(
          positions[i].x + CELL_SIZE / 2,
          0.01,
          positions[i].z + CELL_SIZE / 2
        );
        instancedMesh.setMatrixAt(i, matrix);
      }

      instancedMesh.instanceMatrix.needsUpdate = true;
      parent.add(instancedMesh);
    }
  }

  private getMaterialForCellType(cellType: CellTypeValue): THREE.Material {
    switch (cellType) {
      case CellType.GRASS: return this.groundMaterials.grass;
      case CellType.STREET: return this.groundMaterials.street;
      case CellType.SIDEWALK: return this.groundMaterials.sidewalk;
      case CellType.ALLEY: return this.groundMaterials.alley;
      default: return this.groundMaterials.grass;
    }
  }

  getChunkData(coord: ChunkCoord): ChunkData | undefined {
    return this.loadedChunks.get(chunkKey(coord));
  }

  getCellType(worldX: number, worldZ: number): CellTypeValue {
    const chunk = worldToChunk(worldX, worldZ);
    const chunkData = this.loadedChunks.get(chunkKey(chunk));
    if (!chunkData) return CellType.GRASS;

    const localX = Math.floor((worldX - chunk.x * CHUNK_WORLD_SIZE) / CELL_SIZE);
    const localZ = Math.floor((worldZ - chunk.z * CHUNK_WORLD_SIZE) / CELL_SIZE);

    if (localX >= 0 && localX < CHUNK_SIZE && localZ >= 0 && localZ < CHUNK_SIZE) {
      return chunkData.cells[localX][localZ];
    }

    return CellType.GRASS;
  }

  // For collision detection
  isWalkable(worldX: number, worldZ: number): boolean {
    const cellType = this.getCellType(worldX, worldZ);
    return cellType !== CellType.BUILDING;
  }
}
