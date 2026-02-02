import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';

export const CatState = {
  IDLE: 'idle',
  WALKING: 'walking',
  RUNNING: 'running',
  SPRAYING: 'spraying',
  JUMPING: 'jumping'
} as const;

export type CatStateType = typeof CatState[keyof typeof CatState];

export class Cat {
  mesh: THREE.Group;
  state: CatStateType = CatState.IDLE;
  sprayMeter: number = 100;
  readonly maxSprayMeter: number = 100;
  readonly sprayRechargeRate: number = 15;
  readonly sprayDrainRate: number = 30;

  private mixer: THREE.AnimationMixer | null = null;
  private runAction: THREE.AnimationAction | null = null;
  private isAnimationPlaying = false;
  private modelLoaded = false;

  color: THREE.Color;
  ownerId: number;

  constructor(color: number = 0xff8c00, ownerId: number = 1) {
    this.mesh = new THREE.Group();
    this.color = new THREE.Color(color);
    this.ownerId = ownerId;
    this.createPlaceholderMesh();
  }

  private createPlaceholderMesh(): void {
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: this.color,
      roughness: 0.8
    });

    const bodyGeometry = new THREE.CapsuleGeometry(0.25, 0.6, 4, 8);
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.rotation.z = Math.PI / 2;
    body.position.y = 0.35;
    this.mesh.add(body);

    const headGeometry = new THREE.SphereGeometry(0.2, 8, 6);
    const head = new THREE.Mesh(headGeometry, bodyMaterial);
    head.position.set(0.45, 0.45, 0);
    head.scale.set(1, 0.9, 0.8);
    this.mesh.add(head);

    const earGeometry = new THREE.ConeGeometry(0.08, 0.15, 4);
    const ear1 = new THREE.Mesh(earGeometry, bodyMaterial);
    ear1.position.set(0.5, 0.65, 0.1);
    ear1.rotation.x = 0.3;
    this.mesh.add(ear1);

    const ear2 = new THREE.Mesh(earGeometry, bodyMaterial);
    ear2.position.set(0.5, 0.65, -0.1);
    ear2.rotation.x = -0.3;
    this.mesh.add(ear2);

    const tailGeometry = new THREE.CylinderGeometry(0.04, 0.02, 0.5, 6);
    const tail = new THREE.Mesh(tailGeometry, bodyMaterial);
    tail.position.set(-0.5, 0.5, 0);
    tail.rotation.z = Math.PI / 3;
    this.mesh.add(tail);

    const legGeometry = new THREE.CylinderGeometry(0.04, 0.04, 0.25, 6);
    const legPositions = [
      [0.25, 0.125, 0.12],
      [0.25, 0.125, -0.12],
      [-0.2, 0.125, 0.12],
      [-0.2, 0.125, -0.12]
    ];

    for (const pos of legPositions) {
      const leg = new THREE.Mesh(legGeometry, bodyMaterial);
      leg.position.set(pos[0], pos[1], pos[2]);
      this.mesh.add(leg);
    }
  }

  async loadModel(url: string, textureUrl?: string): Promise<void> {
    const loader = new FBXLoader();
    const textureLoader = new THREE.TextureLoader();

    try {
      const fbx = await loader.loadAsync(url);

      // Log model info for debugging
      console.log('FBX loaded:', fbx);
      console.log('Animations:', fbx.animations);

      // Get bounding box to determine proper scale
      const box = new THREE.Box3().setFromObject(fbx);
      const size = box.getSize(new THREE.Vector3());
      console.log('Model original size:', size);

      // Scale to reasonable cat size (~1.8m for visibility in game)
      const targetHeight = 1.8;
      const scale = targetHeight / size.y;
      fbx.scale.setScalar(scale);
      console.log('Applied scale:', scale, '-> new height:', targetHeight);

      // Center the model and put feet on ground
      box.setFromObject(fbx);
      const center = box.getCenter(new THREE.Vector3());
      fbx.position.x = -center.x;
      fbx.position.z = -center.z;
      fbx.position.y = -box.min.y;

      // Load texture if provided
      let texture: THREE.Texture | null = null;
      if (textureUrl) {
        try {
          texture = await textureLoader.loadAsync(textureUrl);
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.flipY = true; // Standard UV orientation
          console.log('Texture loaded:', textureUrl);
        } catch (e) {
          console.warn('Could not load texture:', e);
        }
      }

      // Apply materials
      fbx.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.castShadow = false;
          child.receiveShadow = false;

          // Apply texture if loaded
          if (texture && child.material) {
            const mat = new THREE.MeshStandardMaterial({
              map: texture,
              roughness: 0.8,
              metalness: 0.1
            });

            // Tint AI cat
            if (this.ownerId === 2) {
              mat.color.setHex(0x8888ff);
            }

            child.material = mat;
          }
        }
      });

      // Clear placeholder
      while (this.mesh.children.length > 0) {
        this.mesh.remove(this.mesh.children[0]);
      }

      this.mesh.add(fbx);
      this.modelLoaded = true;

      // Set up animation mixer
      if (fbx.animations && fbx.animations.length > 0) {
        this.mixer = new THREE.AnimationMixer(fbx);

        // Use first animation
        const clip = fbx.animations[0];
        console.log('Animation clip:', clip.name, 'duration:', clip.duration);

        this.runAction = this.mixer.clipAction(clip);
        this.runAction.setLoop(THREE.LoopRepeat, Infinity);

        console.log(`Cat model loaded with ${fbx.animations.length} animation(s)`);
      } else {
        console.warn('No animations found in FBX file');
      }
    } catch (error) {
      console.error('Could not load cat model:', error);
    }
  }

  update(deltaTime: number, isSpraying: boolean): void {
    // Handle spray meter
    if (isSpraying && this.sprayMeter > 0) {
      this.sprayMeter = Math.max(0, this.sprayMeter - this.sprayDrainRate * deltaTime);
      this.state = CatState.SPRAYING;
    } else {
      if (this.sprayMeter < this.maxSprayMeter) {
        this.sprayMeter = Math.min(
          this.maxSprayMeter,
          this.sprayMeter + this.sprayRechargeRate * deltaTime
        );
      }
      if (this.state === CatState.SPRAYING) {
        this.state = CatState.IDLE;
      }
    }

    // Update animation mixer
    if (this.mixer) {
      this.mixer.update(deltaTime);
    }

    // Control animation based on movement state
    const shouldAnimate = this.state === CatState.WALKING ||
                         this.state === CatState.RUNNING ||
                         this.state === CatState.SPRAYING;

    if (this.runAction) {
      if (shouldAnimate && !this.isAnimationPlaying) {
        this.runAction.reset();
        this.runAction.play();
        this.isAnimationPlaying = true;
      } else if (!shouldAnimate && this.isAnimationPlaying) {
        this.runAction.stop();
        this.isAnimationPlaying = false;
      }

      // Adjust animation speed
      if (this.isAnimationPlaying) {
        if (this.state === CatState.RUNNING) {
          this.runAction.timeScale = 1.5;
        } else {
          this.runAction.timeScale = 1.0;
        }
      }
    }

    // Fallback bob animation for placeholder
    if (!this.modelLoaded) {
      if (this.state === CatState.WALKING || this.state === CatState.RUNNING) {
        const speed = this.state === CatState.RUNNING ? 15 : 10;
        const amplitude = this.state === CatState.RUNNING ? 0.05 : 0.03;
        this.mesh.position.y = Math.abs(Math.sin(Date.now() / 1000 * speed)) * amplitude;
      }
    }
  }

  canSpray(): boolean {
    return this.sprayMeter > 5;
  }

  get position(): THREE.Vector3 {
    return this.mesh.position;
  }

  set position(pos: THREE.Vector3) {
    this.mesh.position.copy(pos);
  }

  get rotation(): THREE.Euler {
    return this.mesh.rotation;
  }
}
