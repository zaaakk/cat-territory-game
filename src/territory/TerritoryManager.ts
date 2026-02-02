import * as THREE from 'three';
import { TerritoryGrid } from './TerritoryGrid';
import { TerritoryRenderer } from './TerritoryRenderer';

interface SprayParticle {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  life: number;
  ownerId: number;
}

interface PaintSplat {
  mesh: THREE.Mesh;
  createdAt: number;
}

export class TerritoryManager {
  private grid: TerritoryGrid;
  private renderer: TerritoryRenderer;
  private scene: THREE.Scene;

  // Spray particles in flight
  private particles: SprayParticle[] = [];

  // Paint splats on ground
  private splats: PaintSplat[] = [];
  private maxSplats = 300;

  // Owner colors
  private ownerColors = new Map<number, THREE.Color>([
    [1, new THREE.Color(0xff8c00)], // Player - orange
    [2, new THREE.Color(0x3366ff)]  // AI - blue
  ]);

  // Particle geometry/materials (reused)
  private particleGeometry = new THREE.SphereGeometry(0.05, 4, 4);
  private splatGeometry = new THREE.CircleGeometry(0.15, 6);

  private particleMaterials = new Map<number, THREE.MeshBasicMaterial>();
  private splatMaterials = new Map<number, THREE.MeshBasicMaterial>();

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.grid = new TerritoryGrid();
    this.renderer = new TerritoryRenderer(scene, this.ownerColors);

    // Pre-create materials for each owner
    for (const [id, color] of this.ownerColors) {
      this.particleMaterials.set(id, new THREE.MeshBasicMaterial({
        color: color,
        transparent: true,
        opacity: 0.8
      }));
      this.splatMaterials.set(id, new THREE.MeshBasicMaterial({
        color: color,
        transparent: true,
        opacity: 0.7,
        side: THREE.DoubleSide
      }));
    }

    // Rotate splat geometry to be horizontal
    this.splatGeometry.rotateX(-Math.PI / 2);
  }

  // Called every frame while spraying
  sprayTick(position: THREE.Vector3, ownerId: number): void {
    // Spawn a few particles per tick
    const numParticles = 2 + Math.floor(Math.random() * 2);

    for (let i = 0; i < numParticles; i++) {
      this.spawnParticle(position, ownerId);
    }
  }

  private spawnParticle(position: THREE.Vector3, ownerId: number): void {
    const material = this.particleMaterials.get(ownerId);
    if (!material) return;

    const mesh = new THREE.Mesh(this.particleGeometry, material);

    // Start behind the cat (at butt level)
    mesh.position.set(
      position.x + (Math.random() - 0.5) * 0.3,
      position.y + 0.3,
      position.z + (Math.random() - 0.5) * 0.3
    );

    // Arc outward and down
    const angle = Math.random() * Math.PI * 2;
    const speed = 1.5 + Math.random() * 1;
    const velocity = new THREE.Vector3(
      Math.cos(angle) * speed * 0.3,
      1 + Math.random() * 0.5,
      Math.sin(angle) * speed * 0.3
    );

    this.scene.add(mesh);
    this.particles.push({
      mesh,
      velocity,
      life: 1,
      ownerId
    });
  }

  private createSplat(position: THREE.Vector3, ownerId: number): void {
    // Remove oldest splat if at max
    if (this.splats.length >= this.maxSplats) {
      const oldest = this.splats.shift()!;
      this.scene.remove(oldest.mesh);
    }

    const material = this.splatMaterials.get(ownerId);
    if (!material) return;

    const mesh = new THREE.Mesh(this.splatGeometry, material);
    mesh.position.set(position.x, 0.02, position.z);
    mesh.rotation.z = Math.random() * Math.PI * 2;
    const scale = 0.8 + Math.random() * 0.6;
    mesh.scale.setScalar(scale);

    this.scene.add(mesh);
    this.splats.push({
      mesh,
      createdAt: Date.now()
    });

    // Update territory grid
    this.grid.spray(position.x, position.z, ownerId);
  }

  update(deltaTime: number): void {
    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];

      // Apply gravity
      p.velocity.y -= 8 * deltaTime;

      // Move particle
      p.mesh.position.add(p.velocity.clone().multiplyScalar(deltaTime));

      // Check if hit ground
      if (p.mesh.position.y <= 0.02) {
        // Create splat at landing position
        this.createSplat(p.mesh.position, p.ownerId);

        // Remove particle
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }

      // Fade out
      p.life -= deltaTime * 2;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
      }
    }

    // Fade old splats
    const now = Date.now();
    for (let i = this.splats.length - 1; i >= 0; i--) {
      const splat = this.splats[i];
      const age = (now - splat.createdAt) / 1000;

      // Start fading after 30 seconds
      if (age > 30) {
        const fadeProgress = (age - 30) / 30; // Fade over 30 more seconds
        const material = splat.mesh.material as THREE.MeshBasicMaterial;
        material.opacity = Math.max(0, 0.7 * (1 - fadeProgress));

        if (fadeProgress >= 1) {
          this.scene.remove(splat.mesh);
          this.splats.splice(i, 1);
        }
      }
    }

    // Update territory grid decay
    this.grid.update(deltaTime);

    // Update territory renderer
    this.renderer.update(this.grid);
  }

  getGrid(): TerritoryGrid {
    return this.grid;
  }

  setOwnerColor(ownerId: number, color: THREE.Color): void {
    this.ownerColors.set(ownerId, color);
  }
}
