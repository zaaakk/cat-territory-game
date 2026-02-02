import * as THREE from 'three';
import { createScene, createRenderer, createLighting } from '../rendering/SceneSetup';
import { CameraManager } from '../rendering/CameraManager';
import { InputManager } from './InputManager';
import { ChunkManager } from '../world/ChunkManager';
import { Cat } from '../entities/Cat';
import { CatController } from '../entities/CatController';
import { CatAI } from '../entities/CatAI';
import { TerritoryManager } from '../territory/TerritoryManager';
import { Minimap } from '../ui/Minimap';

export class Game {
  private scene: THREE.Scene;
  private renderer: THREE.WebGLRenderer;
  private cameraManager: CameraManager;
  private input: InputManager;
  private chunkManager: ChunkManager;

  private playerCat: Cat;
  private playerController: CatController;
  private aiCat: Cat;
  private aiController: CatAI;

  private territoryManager: TerritoryManager;
  private minimap: Minimap;

  private clock = new THREE.Clock();
  private isRunning = false;

  constructor() {
    // Create core systems
    this.scene = createScene();
    this.renderer = createRenderer();
    this.cameraManager = new CameraManager();
    this.input = new InputManager();

    // Add renderer to DOM
    document.body.appendChild(this.renderer.domElement);

    // Handle resize
    window.addEventListener('resize', () => {
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    // Create world
    const worldSeed = 12345;
    this.chunkManager = new ChunkManager(this.scene, worldSeed);

    // Create lighting
    createLighting(this.scene);

    // Create territory system
    this.territoryManager = new TerritoryManager(this.scene);

    // Create player cat (owner ID 1)
    this.playerCat = new Cat(0xff8c00, 1);
    this.playerCat.position = new THREE.Vector3(0, 0, 0);
    this.scene.add(this.playerCat.mesh);

    // Load animated cat model for player
    this.playerCat.loadModel('/models/cat_running.fbx', '/models/textured_mesh_34_baseColor.jpg');

    // Create player controller
    this.playerController = new CatController(
      this.playerCat,
      this.input,
      this.cameraManager,
      this.chunkManager
    );

    // Hook up continuous spray callback
    this.playerController.onSprayTick = (position, ownerId) => {
      this.territoryManager.sprayTick(position, ownerId);
    };

    // Set camera target
    this.cameraManager.setTarget(this.playerCat.mesh);

    // Create AI cat (owner ID 2)
    this.aiCat = new Cat(0x3366ff, 2);
    const aiStartPos = new THREE.Vector3(30, 0, 30);
    this.scene.add(this.aiCat.mesh);

    // Load animated cat model for AI (same model for now, tinted blue)
    this.aiCat.loadModel('/models/cat_running.fbx', '/models/textured_mesh_34_baseColor.jpg');

    this.aiController = new CatAI(this.aiCat, this.chunkManager, aiStartPos);
    this.aiController.onSprayTick = (position, ownerId) => {
      this.territoryManager.sprayTick(position, ownerId);
    };

    // Create minimap
    this.minimap = new Minimap(180);

    // Create spray meter HUD
    this.createSprayMeter();

    // Create instructions overlay
    this.createInstructions();

    // Load initial chunks
    this.chunkManager.update(this.playerCat.position);
  }

  private createSprayMeter(): void {
    const container = document.createElement('div');
    container.style.position = 'fixed';
    container.style.bottom = '30px';
    container.style.left = '50%';
    container.style.transform = 'translateX(-50%)';
    container.style.width = '200px';
    container.style.height = '8px';
    container.style.backgroundColor = 'rgba(0,0,0,0.5)';
    container.style.borderRadius = '4px';
    container.style.overflow = 'hidden';
    container.style.border = '1px solid rgba(255,255,255,0.3)';

    const fill = document.createElement('div');
    fill.style.height = '100%';
    fill.style.backgroundColor = '#ff8c00';
    fill.style.transition = 'width 0.05s';
    fill.style.borderRadius = '4px';
    fill.id = 'spray-meter-fill';

    container.appendChild(fill);
    document.body.appendChild(container);
  }

  private createInstructions(): void {
    const instructions = document.createElement('div');
    instructions.style.position = 'fixed';
    instructions.style.top = '50%';
    instructions.style.left = '50%';
    instructions.style.transform = 'translate(-50%, -50%)';
    instructions.style.padding = '30px';
    instructions.style.backgroundColor = 'rgba(0,0,0,0.8)';
    instructions.style.borderRadius = '10px';
    instructions.style.color = '#fff';
    instructions.style.fontFamily = 'Arial, sans-serif';
    instructions.style.textAlign = 'center';
    instructions.style.zIndex = '1000';
    instructions.id = 'instructions';

    instructions.innerHTML = `
      <h2 style="margin-top:0; color:#ff8c00;">🐱 Cat Territory</h2>
      <p>Explore the neighborhood and mark your territory!</p>
      <div style="text-align:left; margin:20px 0;">
        <p><strong>WASD</strong> - Move</p>
        <p><strong>Mouse</strong> - Look around</p>
        <p><strong>Shift</strong> - Run</p>
        <p><strong>Space</strong> - Jump</p>
        <p><strong>Hold E</strong> - Spray (graffiti style!)</p>
      </div>
      <p style="color:#3366ff;">An AI cat roams the neighborhood too!</p>
      <p style="margin-top:20px; font-size:14px; opacity:0.7;">Click to start</p>
    `;

    document.body.appendChild(instructions);

    const removeInstructions = () => {
      instructions.style.transition = 'opacity 0.5s';
      instructions.style.opacity = '0';
      setTimeout(() => instructions.remove(), 500);
      document.removeEventListener('click', removeInstructions);
    };

    document.addEventListener('click', removeInstructions);
  }

  start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    this.clock.start();
    this.gameLoop();
  }

  private gameLoop = (): void => {
    if (!this.isRunning) return;

    const deltaTime = Math.min(this.clock.getDelta(), 0.1);

    // Update player (controller handles cat.update internally)
    this.playerController.update(deltaTime);

    // Update AI
    this.aiController.setPlayerPosition(this.playerCat.position);
    this.aiController.update(deltaTime);

    // Update camera
    this.cameraManager.update(deltaTime, this.input);

    // Update world chunks based on player position
    this.chunkManager.update(this.playerCat.position);

    // Update territory (particles, splats, decay)
    this.territoryManager.update(deltaTime);

    // Update minimap
    this.minimap.setPlayerPosition(this.playerCat.position, this.playerCat.mesh.rotation.y);
    this.minimap.setAIPositions([this.aiCat.position]);
    this.minimap.update(this.territoryManager.getGrid());

    // Update spray meter HUD
    const fill = document.getElementById('spray-meter-fill');
    if (fill) {
      fill.style.width = `${this.playerCat.sprayMeter}%`;
    }

    // Render
    this.renderer.render(this.scene, this.cameraManager.camera);

    requestAnimationFrame(this.gameLoop);
  };

  stop(): void {
    this.isRunning = false;
  }
}
