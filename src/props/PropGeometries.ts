import * as THREE from 'three';
import { Materials } from '../rendering/MaterialFactory';

// Load wall texture for park walls
const textureLoader = new THREE.TextureLoader();
const wallTexture = textureLoader.load('/textures/wall.jpg');
wallTexture.wrapS = THREE.RepeatWrapping;
wallTexture.wrapT = THREE.RepeatWrapping;
wallTexture.repeat.set(2, 1);
wallTexture.colorSpace = THREE.SRGBColorSpace;
const wallMaterial = new THREE.MeshBasicMaterial({ map: wallTexture });

export class PropGeometries {
  private static cache = new Map<string, THREE.BufferGeometry>();
  private static materialCache = new Map<string, THREE.Material>();

  static createTree(): THREE.Group {
    const tree = new THREE.Group();

    // Trunk - simplified
    const trunkGeometry = new THREE.CylinderGeometry(0.15, 0.2, 2, 5);
    const trunkMaterial = Materials.bark();
    const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
    trunk.position.y = 1;
    tree.add(trunk);

    // Single foliage sphere - simplified
    const leavesMaterial = Materials.leaves();
    const foliage = new THREE.Mesh(
      new THREE.SphereGeometry(1.8, 5, 4),
      leavesMaterial
    );
    foliage.position.y = 3.2;
    tree.add(foliage);

    return tree;
  }

  static createFence(): THREE.Group {
    const wall = new THREE.Group();

    // Stone/brick wall for park areas
    const wallGeometry = new THREE.BoxGeometry(4, 1.5, 0.3);
    const wallMesh = new THREE.Mesh(wallGeometry, wallMaterial);
    wallMesh.position.y = 0.75;
    wall.add(wallMesh);

    return wall;
  }

  static createCar(color: number = 0x3366cc): THREE.Group {
    const car = new THREE.Group();
    const bodyMaterial = Materials.car(color);

    // Body - single box
    const bodyGeometry = new THREE.BoxGeometry(2, 0.8, 1.2);
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.position.y = 0.5;
    car.add(body);

    // Cabin - single box
    const cabinGeometry = new THREE.BoxGeometry(1.2, 0.5, 1);
    const cabin = new THREE.Mesh(cabinGeometry, bodyMaterial);
    cabin.position.set(-0.2, 1.05, 0);
    car.add(cabin);

    return car;
  }

  static createTrashcan(): THREE.Group {
    const trashcan = new THREE.Group();
    const metalMaterial = new THREE.MeshBasicMaterial({ color: 0x666666 });

    const bodyGeometry = new THREE.CylinderGeometry(0.25, 0.2, 0.8, 5);
    const body = new THREE.Mesh(bodyGeometry, metalMaterial);
    body.position.y = 0.4;
    trashcan.add(body);

    return trashcan;
  }

  static createDumpster(): THREE.Group {
    const dumpster = new THREE.Group();
    const metalMaterial = new THREE.MeshBasicMaterial({ color: 0x2d5a27 });

    const bodyGeometry = new THREE.BoxGeometry(2, 1.2, 1);
    const body = new THREE.Mesh(bodyGeometry, metalMaterial);
    body.position.y = 0.6;
    dumpster.add(body);

    return dumpster;
  }

  static createBox(): THREE.Group {
    const box = new THREE.Group();
    const cardboardMaterial = new THREE.MeshStandardMaterial({ color: 0xc4a574, roughness: 0.9 });

    const boxGeometry = new THREE.BoxGeometry(0.6, 0.4, 0.5);
    const boxMesh = new THREE.Mesh(boxGeometry, cardboardMaterial);
    boxMesh.position.y = 0.2;
    boxMesh.castShadow = true;
    box.add(boxMesh);

    return box;
  }

  static createLamppost(): THREE.Group {
    const lamppost = new THREE.Group();
    const metalMaterial = new THREE.MeshBasicMaterial({ color: 0x333333 });

    // Pole - simplified
    const poleGeometry = new THREE.CylinderGeometry(0.08, 0.1, 4, 4);
    const pole = new THREE.Mesh(poleGeometry, metalMaterial);
    pole.position.y = 2;
    lamppost.add(pole);

    // Lamp - just a box, no light for performance
    const lampGeometry = new THREE.BoxGeometry(0.3, 0.3, 0.3);
    const lamp = new THREE.Mesh(lampGeometry, new THREE.MeshBasicMaterial({ color: 0xffffcc }));
    lamp.position.set(0, 4.1, 0);
    lamppost.add(lamp);

    return lamppost;
  }

  static createBench(): THREE.Group {
    const bench = new THREE.Group();
    const woodMaterial = Materials.wood();

    // Simple bench - single box
    const seatGeometry = new THREE.BoxGeometry(1.5, 0.1, 0.5);
    const seat = new THREE.Mesh(seatGeometry, woodMaterial);
    seat.position.y = 0.45;
    bench.add(seat);

    return bench;
  }

  static createHydrant(): THREE.Group {
    const hydrant = new THREE.Group();
    const material = new THREE.MeshBasicMaterial({ color: 0xcc0000 });

    // Simple cylinder
    const bodyGeometry = new THREE.CylinderGeometry(0.12, 0.15, 0.6, 5);
    const body = new THREE.Mesh(bodyGeometry, material);
    body.position.y = 0.3;
    hydrant.add(body);

    return hydrant;
  }

  static create(type: string): THREE.Group {
    const carColors = [0x3366cc, 0xcc3333, 0x33cc33, 0xcccc33, 0x666666, 0xffffff, 0x111111];
    const randomColor = carColors[Math.floor(Math.random() * carColors.length)];

    switch (type) {
      case 'tree': return this.createTree();
      case 'fence': return this.createFence();
      case 'car': return this.createCar(randomColor);
      case 'trashcan': return this.createTrashcan();
      case 'dumpster': return this.createDumpster();
      case 'box': return this.createBox();
      case 'lamppost': return this.createLamppost();
      case 'bench': return this.createBench();
      case 'hydrant': return this.createHydrant();
      default: return new THREE.Group();
    }
  }
}
