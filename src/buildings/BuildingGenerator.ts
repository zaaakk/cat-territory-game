import * as THREE from 'three';
import type { BuildingData } from '../world/WorldGrid';

// Load building texture
const textureLoader = new THREE.TextureLoader();
const buildingsTexture = textureLoader.load('/textures/buildings.jpg');
buildingsTexture.colorSpace = THREE.SRGBColorSpace;

// Shared materials
const wallMaterial = new THREE.MeshBasicMaterial({ map: buildingsTexture });
const roofMaterial = new THREE.MeshBasicMaterial({ color: 0x4a3728 });

export class BuildingGenerator {
  generateBuilding(data: BuildingData, chunkOffset: THREE.Vector3): THREE.Group {
    const building = new THREE.Group();

    // Main building body - single box with texture stretched
    const bodyGeometry = new THREE.BoxGeometry(data.width - 0.2, data.height, data.depth - 0.2);
    const body = new THREE.Mesh(bodyGeometry, wallMaterial);
    body.position.set(
      data.x + data.width / 2 + chunkOffset.x,
      data.height / 2,
      data.z + data.depth / 2 + chunkOffset.z
    );
    building.add(body);

    // Simple flat roof
    const roofGeometry = new THREE.BoxGeometry(data.width, 0.3, data.depth);
    const roof = new THREE.Mesh(roofGeometry, roofMaterial);
    roof.position.set(
      data.x + data.width / 2 + chunkOffset.x,
      data.height + 0.15,
      data.z + data.depth / 2 + chunkOffset.z
    );
    building.add(roof);

    return building;
  }
}
