import * as THREE from 'three';
import { Cat, CatState } from './Cat';
import type { InputManager } from '../core/InputManager';
import type { CameraManager } from '../rendering/CameraManager';
import type { ChunkManager } from '../world/ChunkManager';

const WALK_SPEED = 5;
const RUN_SPEED = 10;
const JUMP_FORCE = 8;
const GRAVITY = 20;

export class CatController {
  private cat: Cat;
  private input: InputManager;
  private camera: CameraManager;
  private world: ChunkManager;

  private velocity = new THREE.Vector3();
  private isGrounded = true;
  private isSpraying = false;

  // Callback for continuous spray
  onSprayTick?: (position: THREE.Vector3, ownerId: number) => void;

  constructor(cat: Cat, input: InputManager, camera: CameraManager, world: ChunkManager) {
    this.cat = cat;
    this.input = input;
    this.camera = camera;
    this.world = world;
  }

  update(deltaTime: number): void {
    // Handle spraying - hold to spray continuously
    this.isSpraying = this.input.spray && this.cat.canSpray();

    if (this.isSpraying) {
      // Emit spray particles/territory while holding
      this.onSprayTick?.(this.cat.position.clone(), this.cat.ownerId);
    }

    // Update cat with spray state
    this.cat.update(deltaTime, this.isSpraying);

    // Movement (slower while spraying)
    const moveDir = new THREE.Vector3();
    const forward = this.camera.getForwardDirection();
    const right = this.camera.getRightDirection();

    if (this.input.forward) moveDir.add(forward);
    if (this.input.backward) moveDir.sub(forward);
    if (this.input.right) moveDir.add(right);
    if (this.input.left) moveDir.sub(right);

    if (moveDir.lengthSq() > 0) {
      moveDir.normalize();
      // Slower while spraying, can't run while spraying
      let speed = this.input.sprint && !this.isSpraying ? RUN_SPEED : WALK_SPEED;
      if (this.isSpraying) speed *= 0.5;
      moveDir.multiplyScalar(speed);

      if (!this.isSpraying) {
        this.cat.state = this.input.sprint ? CatState.RUNNING : CatState.WALKING;
      }

      const targetRotation = Math.atan2(moveDir.x, moveDir.z);
      this.cat.mesh.rotation.y = THREE.MathUtils.lerp(
        this.cat.mesh.rotation.y,
        targetRotation,
        10 * deltaTime
      );
    } else if (!this.isSpraying) {
      this.cat.state = CatState.IDLE;
    }

    this.velocity.x = moveDir.x;
    this.velocity.z = moveDir.z;

    // Jumping (not while spraying)
    if (this.input.jump && this.isGrounded && !this.isSpraying) {
      this.velocity.y = JUMP_FORCE;
      this.isGrounded = false;
      this.cat.state = CatState.JUMPING;
    }

    if (!this.isGrounded) {
      this.velocity.y -= GRAVITY * deltaTime;
    }

    const newPos = this.cat.position.clone();
    newPos.x += this.velocity.x * deltaTime;
    newPos.z += this.velocity.z * deltaTime;
    newPos.y += this.velocity.y * deltaTime;

    if (newPos.y <= 0) {
      newPos.y = 0;
      this.velocity.y = 0;
      this.isGrounded = true;
    }

    const canMoveX = this.world.isWalkable(
      newPos.x + Math.sign(this.velocity.x) * 0.3,
      this.cat.position.z
    );
    const canMoveZ = this.world.isWalkable(
      this.cat.position.x,
      newPos.z + Math.sign(this.velocity.z) * 0.3
    );

    if (!canMoveX) {
      newPos.x = this.cat.position.x;
      this.velocity.x = 0;
    }
    if (!canMoveZ) {
      newPos.z = this.cat.position.z;
      this.velocity.z = 0;
    }

    this.cat.position = newPos;
  }
}
