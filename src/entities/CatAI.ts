import * as THREE from 'three';
import { Cat, CatState } from './Cat';
import type { ChunkManager } from '../world/ChunkManager';

const AIState = {
  WANDERING: 0,
  RESTING: 1,
  SPRAYING: 2,
  INVESTIGATING: 3,
  PATROLLING: 4
} as const;

type AIStateType = typeof AIState[keyof typeof AIState];

const AI_WALK_SPEED = 4;
const WANDER_RADIUS = 50;
const REST_DURATION_MIN = 3;
const REST_DURATION_MAX = 10;
const SPRAY_DURATION_MIN = 1;
const SPRAY_DURATION_MAX = 3;
const SPRAY_COOLDOWN = 12;
const INVESTIGATION_RANGE = 20;

export class CatAI {
  private cat: Cat;
  private world: ChunkManager;
  private aiState: AIStateType = AIState.WANDERING;

  private targetPosition = new THREE.Vector3();
  private homePosition = new THREE.Vector3();
  private restTimer = 0;
  private sprayTimer = 0;
  private sprayCooldown = 0;
  private stuckTimer = 0;
  private lastPosition = new THREE.Vector3();

  private playerPosition: THREE.Vector3 | null = null;
  private investigationTarget: THREE.Vector3 | null = null;

  // Callback for spray tick (like player)
  onSprayTick?: (position: THREE.Vector3, ownerId: number) => void;

  private patrolPoints: THREE.Vector3[] = [];
  private currentPatrolIndex = 0;

  // Track if currently spraying this frame
  private isSpraying = false;

  constructor(cat: Cat, world: ChunkManager, startPosition: THREE.Vector3) {
    this.cat = cat;
    this.world = world;
    this.homePosition.copy(startPosition);
    this.cat.position = startPosition.clone();
    this.pickNewWanderTarget();

    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const radius = 20 + Math.random() * 30;
      this.patrolPoints.push(new THREE.Vector3(
        startPosition.x + Math.cos(angle) * radius,
        0,
        startPosition.z + Math.sin(angle) * radius
      ));
    }
  }

  update(deltaTime: number): void {
    this.sprayCooldown = Math.max(0, this.sprayCooldown - deltaTime);
    this.isSpraying = false;

    // Check if stuck
    if (this.cat.position.distanceTo(this.lastPosition) < 0.1) {
      this.stuckTimer += deltaTime;
      if (this.stuckTimer > 2) {
        this.pickNewWanderTarget();
        this.stuckTimer = 0;
        this.aiState = AIState.WANDERING;
      }
    } else {
      this.stuckTimer = 0;
    }
    this.lastPosition.copy(this.cat.position);

    switch (this.aiState) {
      case AIState.WANDERING:
        this.updateWandering(deltaTime);
        break;
      case AIState.RESTING:
        this.updateResting(deltaTime);
        break;
      case AIState.SPRAYING:
        this.updateSpraying(deltaTime);
        break;
      case AIState.INVESTIGATING:
        this.updateInvestigating(deltaTime);
        break;
      case AIState.PATROLLING:
        this.updatePatrolling(deltaTime);
        break;
    }

    this.cat.update(deltaTime, this.isSpraying);
  }

  private updateWandering(deltaTime: number): void {
    const distToTarget = this.moveToward(this.targetPosition, AI_WALK_SPEED, deltaTime);

    if (distToTarget < 2) {
      const action = Math.random();

      if (action < 0.25 && this.sprayCooldown === 0 && this.cat.canSpray()) {
        this.aiState = AIState.SPRAYING;
        this.sprayTimer = SPRAY_DURATION_MIN + Math.random() * (SPRAY_DURATION_MAX - SPRAY_DURATION_MIN);
      } else if (action < 0.4) {
        this.aiState = AIState.RESTING;
        this.restTimer = REST_DURATION_MIN + Math.random() * (REST_DURATION_MAX - REST_DURATION_MIN);
        this.cat.state = CatState.IDLE;
      } else if (action < 0.55) {
        this.aiState = AIState.PATROLLING;
        this.currentPatrolIndex = Math.floor(Math.random() * this.patrolPoints.length);
      } else {
        this.pickNewWanderTarget();
      }
    }

    if (this.playerPosition && Math.random() < 0.002) {
      const distToPlayer = this.cat.position.distanceTo(this.playerPosition);
      if (distToPlayer < INVESTIGATION_RANGE && distToPlayer > 5) {
        this.aiState = AIState.INVESTIGATING;
        this.investigationTarget = this.playerPosition.clone();
      }
    }
  }

  private updateResting(deltaTime: number): void {
    this.restTimer -= deltaTime;
    this.cat.state = CatState.IDLE;

    if (this.restTimer <= 0) {
      this.aiState = AIState.WANDERING;
      this.pickNewWanderTarget();
    }
  }

  private updateSpraying(deltaTime: number): void {
    this.sprayTimer -= deltaTime;

    if (this.sprayTimer > 0 && this.cat.canSpray()) {
      // Spray continuously
      this.isSpraying = true;
      this.onSprayTick?.(this.cat.position.clone(), this.cat.ownerId);
    } else {
      // Done spraying
      this.sprayCooldown = SPRAY_COOLDOWN;
      this.aiState = AIState.WANDERING;
      this.pickNewWanderTarget();
    }
  }

  private updateInvestigating(deltaTime: number): void {
    if (!this.investigationTarget) {
      this.aiState = AIState.WANDERING;
      return;
    }

    const dist = this.moveToward(this.investigationTarget, AI_WALK_SPEED * 0.8, deltaTime);

    if (dist < 5) {
      const lookDir = this.playerPosition!.clone().sub(this.cat.position);
      this.cat.mesh.rotation.y = Math.atan2(lookDir.x, lookDir.z);

      this.restTimer -= deltaTime;
      if (this.restTimer <= 0) {
        this.aiState = AIState.WANDERING;
        this.pickNewWanderTarget();
      }
    }

    if (this.playerPosition) {
      const playerDist = this.cat.position.distanceTo(this.playerPosition);
      if (playerDist < 3) {
        const awayDir = this.cat.position.clone().sub(this.playerPosition).normalize();
        this.targetPosition.copy(this.cat.position).add(awayDir.multiplyScalar(20));
        this.aiState = AIState.WANDERING;
        this.cat.state = CatState.RUNNING;
      }
    }
  }

  private updatePatrolling(deltaTime: number): void {
    const patrolTarget = this.patrolPoints[this.currentPatrolIndex];
    const dist = this.moveToward(patrolTarget, AI_WALK_SPEED, deltaTime);

    if (dist < 2) {
      // Chance to spray at patrol point
      if (this.sprayCooldown === 0 && this.cat.canSpray() && Math.random() < 0.5) {
        this.aiState = AIState.SPRAYING;
        this.sprayTimer = SPRAY_DURATION_MIN + Math.random() * (SPRAY_DURATION_MAX - SPRAY_DURATION_MIN);
        return;
      }

      this.currentPatrolIndex = (this.currentPatrolIndex + 1) % this.patrolPoints.length;

      if (Math.random() < 0.2) {
        this.aiState = Math.random() < 0.5 ? AIState.WANDERING : AIState.RESTING;
        if (this.aiState === AIState.RESTING) {
          this.restTimer = REST_DURATION_MIN + Math.random() * (REST_DURATION_MAX - REST_DURATION_MIN);
        } else {
          this.pickNewWanderTarget();
        }
      }
    }
  }

  private moveToward(target: THREE.Vector3, speed: number, deltaTime: number): number {
    const direction = target.clone().sub(this.cat.position);
    direction.y = 0;
    const distance = direction.length();

    if (distance > 0.5) {
      direction.normalize();

      const newPos = this.cat.position.clone();
      newPos.x += direction.x * speed * deltaTime;
      newPos.z += direction.z * speed * deltaTime;

      if (this.world.isWalkable(newPos.x, newPos.z)) {
        this.cat.position = newPos;
        if (!this.isSpraying) {
          this.cat.state = speed > AI_WALK_SPEED ? CatState.RUNNING : CatState.WALKING;
        }

        const targetRotation = Math.atan2(direction.x, direction.z);
        this.cat.mesh.rotation.y = THREE.MathUtils.lerp(
          this.cat.mesh.rotation.y,
          targetRotation,
          5 * deltaTime
        );
      } else {
        this.pickNewWanderTarget();
      }
    }

    return distance;
  }

  private pickNewWanderTarget(): void {
    const angle = Math.random() * Math.PI * 2;
    const radius = Math.random() * WANDER_RADIUS;

    this.targetPosition.set(
      this.homePosition.x + Math.cos(angle) * radius,
      0,
      this.homePosition.z + Math.sin(angle) * radius
    );

    this.restTimer = 2;
  }

  setPlayerPosition(position: THREE.Vector3): void {
    this.playerPosition = position;
  }

  get position(): THREE.Vector3 {
    return this.cat.position;
  }
}
