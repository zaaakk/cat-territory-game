import * as THREE from 'three';
import type { InputManager } from '../core/InputManager';

export class CameraManager {
  camera: THREE.PerspectiveCamera;
  private target: THREE.Object3D | null = null;
  private offset = new THREE.Vector3(0, 3, 6);
  private currentOffset = new THREE.Vector3(0, 3, 6);
  private lookAhead = new THREE.Vector3();
  private yaw = 0;
  private pitch = 0.2;
  private distance = 6;
  private mouseSensitivity = 0.002;

  constructor() {
    this.camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      500
    );

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
    });
  }

  setTarget(object: THREE.Object3D): void {
    this.target = object;
    this.yaw = object.rotation.y + Math.PI;
  }

  update(deltaTime: number, input: InputManager): void {
    if (!this.target) return;

    // Update rotation from mouse
    const mouse = input.getMouseMovement();
    this.yaw -= mouse.x * this.mouseSensitivity;
    this.pitch -= mouse.y * this.mouseSensitivity;
    this.pitch = Math.max(-0.5, Math.min(1.2, this.pitch));

    // Calculate camera position
    const targetPos = this.target.position.clone();
    targetPos.y += 1; // Look at cat's back, not feet

    // Offset based on yaw and pitch
    this.offset.set(
      Math.sin(this.yaw) * this.distance * Math.cos(this.pitch),
      this.distance * Math.sin(this.pitch) + 1,
      Math.cos(this.yaw) * this.distance * Math.cos(this.pitch)
    );

    // Smooth camera follow
    const smoothing = 1 - Math.pow(0.001, deltaTime);
    this.currentOffset.lerp(this.offset, smoothing);

    const desiredPosition = targetPos.clone().add(this.currentOffset);
    this.camera.position.lerp(desiredPosition, smoothing);

    // Look at target with slight look-ahead
    this.lookAhead.copy(targetPos);
    this.camera.lookAt(this.lookAhead);
  }

  getForwardDirection(): THREE.Vector3 {
    // Get forward direction based on camera yaw (ignore pitch for movement)
    return new THREE.Vector3(
      -Math.sin(this.yaw),
      0,
      -Math.cos(this.yaw)
    ).normalize();
  }

  getRightDirection(): THREE.Vector3 {
    return new THREE.Vector3(
      -Math.cos(this.yaw),
      0,
      Math.sin(this.yaw)
    ).normalize();
  }

  getYaw(): number {
    return this.yaw;
  }
}
