import * as THREE from 'three';

const textureLoader = new THREE.TextureLoader();
const textureCache = new Map<string, THREE.Texture>();

function loadTexture(path: string, repeatX = 1, repeatY = 1): THREE.Texture {
  const key = `${path}_${repeatX}_${repeatY}`;
  if (textureCache.has(key)) {
    return textureCache.get(key)!;
  }

  const texture = textureLoader.load(path);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.colorSpace = THREE.SRGBColorSpace;

  textureCache.set(key, texture);
  return texture;
}

// Procedural textures when images aren't available
function createProceduralTexture(
  width: number,
  height: number,
  drawFunc: (ctx: CanvasRenderingContext2D) => void
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  drawFunc(ctx);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Brick texture
export function createBrickTexture(): THREE.CanvasTexture {
  return createProceduralTexture(256, 256, (ctx) => {
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(0, 0, 256, 256);

    const brickWidth = 64;
    const brickHeight = 32;
    const mortarSize = 4;

    ctx.fillStyle = '#654321';
    for (let y = 0; y < 256; y += brickHeight) {
      const offset = ((y / brickHeight) % 2) * (brickWidth / 2);
      for (let x = -brickWidth; x < 256 + brickWidth; x += brickWidth) {
        const bx = x + offset;
        // Brick color variation
        const shade = 0.8 + Math.random() * 0.4;
        ctx.fillStyle = `rgb(${Math.floor(139 * shade)}, ${Math.floor(69 * shade)}, ${Math.floor(19 * shade)})`;
        ctx.fillRect(
          bx + mortarSize,
          y + mortarSize,
          brickWidth - mortarSize * 2,
          brickHeight - mortarSize * 2
        );
      }
    }
  });
}

// Stone/concrete texture
export function createStoneTexture(): THREE.CanvasTexture {
  return createProceduralTexture(256, 256, (ctx) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);

    // Add noise
    for (let i = 0; i < 5000; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const shade = Math.floor(100 + Math.random() * 60);
      ctx.fillStyle = `rgb(${shade}, ${shade}, ${shade})`;
      ctx.fillRect(x, y, 2, 2);
    }
  });
}

// Cobblestone texture
export function createCobblestoneTexture(): THREE.CanvasTexture {
  return createProceduralTexture(256, 256, (ctx) => {
    ctx.fillStyle = '#4a4a4a';
    ctx.fillRect(0, 0, 256, 256);

    // Draw cobblestones
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const offset = (y % 2) * 16;
        const cx = x * 32 + offset + Math.random() * 4 - 2;
        const cy = y * 32 + Math.random() * 4 - 2;
        const shade = 60 + Math.random() * 40;
        ctx.fillStyle = `rgb(${shade}, ${shade}, ${shade + 5})`;
        ctx.beginPath();
        ctx.ellipse(cx + 16, cy + 16, 14, 12, Math.random() * 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
}

// Grass texture
export function createGrassTexture(): THREE.CanvasTexture {
  return createProceduralTexture(256, 256, (ctx) => {
    ctx.fillStyle = '#228B22';
    ctx.fillRect(0, 0, 256, 256);

    // Add grass blades
    for (let i = 0; i < 2000; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const shade = Math.floor(34 + Math.random() * 50);
      ctx.fillStyle = `rgb(${shade}, ${100 + Math.floor(Math.random() * 55)}, ${shade})`;
      ctx.fillRect(x, y, 1, 3 + Math.random() * 3);
    }
  });
}

// Asphalt texture
export function createAsphaltTexture(): THREE.CanvasTexture {
  return createProceduralTexture(256, 256, (ctx) => {
    ctx.fillStyle = '#2f2f2f';
    ctx.fillRect(0, 0, 256, 256);

    // Add aggregate
    for (let i = 0; i < 3000; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const shade = Math.floor(30 + Math.random() * 40);
      ctx.fillStyle = `rgb(${shade}, ${shade}, ${shade})`;
      ctx.fillRect(x, y, 1 + Math.random() * 2, 1 + Math.random() * 2);
    }
  });
}

// Sidewalk texture
export function createSidewalkTexture(): THREE.CanvasTexture {
  return createProceduralTexture(256, 256, (ctx) => {
    ctx.fillStyle = '#c0c0c0';
    ctx.fillRect(0, 0, 256, 256);

    // Grid lines
    ctx.strokeStyle = '#a0a0a0';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, 248, 248);
    ctx.strokeRect(128, 4, 1, 248);
    ctx.strokeRect(4, 128, 248, 1);

    // Add noise
    for (let i = 0; i < 2000; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const shade = Math.floor(170 + Math.random() * 40);
      ctx.fillStyle = `rgb(${shade}, ${shade}, ${shade})`;
      ctx.fillRect(x, y, 1, 1);
    }
  });
}

// Roof shingle texture
export function createRoofTexture(): THREE.CanvasTexture {
  return createProceduralTexture(256, 256, (ctx) => {
    ctx.fillStyle = '#4a3728';
    ctx.fillRect(0, 0, 256, 256);

    const shingleHeight = 24;
    const shingleWidth = 40;

    for (let y = 0; y < 256; y += shingleHeight) {
      const offset = ((y / shingleHeight) % 2) * (shingleWidth / 2);
      for (let x = -shingleWidth; x < 256 + shingleWidth; x += shingleWidth) {
        const shade = 0.8 + Math.random() * 0.4;
        ctx.fillStyle = `rgb(${Math.floor(74 * shade)}, ${Math.floor(55 * shade)}, ${Math.floor(40 * shade)})`;
        ctx.fillRect(x + offset + 2, y + 2, shingleWidth - 4, shingleHeight - 4);
      }
    }
  });
}

// Plaster/stucco texture
export function createPlasterTexture(): THREE.CanvasTexture {
  return createProceduralTexture(256, 256, (ctx) => {
    ctx.fillStyle = '#f5f5dc';
    ctx.fillRect(0, 0, 256, 256);

    // Add subtle texture
    for (let i = 0; i < 8000; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const shade = Math.floor(230 + Math.random() * 25);
      ctx.fillStyle = `rgb(${shade}, ${shade}, ${shade - 10})`;
      ctx.fillRect(x, y, 1, 1);
    }
  });
}

// Wood fence texture
export function createWoodTexture(): THREE.CanvasTexture {
  return createProceduralTexture(256, 256, (ctx) => {
    ctx.fillStyle = '#8B7355';
    ctx.fillRect(0, 0, 256, 256);

    // Wood grain
    ctx.strokeStyle = '#6B5344';
    ctx.lineWidth = 1;
    for (let i = 0; i < 50; i++) {
      const y = Math.random() * 256;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(64, y + Math.random() * 10 - 5, 192, y + Math.random() * 10 - 5, 256, y);
      ctx.stroke();
    }
  });
}

// Tree bark texture
export function createBarkTexture(): THREE.CanvasTexture {
  return createProceduralTexture(128, 256, (ctx) => {
    ctx.fillStyle = '#4a3728';
    ctx.fillRect(0, 0, 128, 256);

    // Vertical bark lines
    ctx.strokeStyle = '#3a2718';
    ctx.lineWidth = 3;
    for (let i = 0; i < 20; i++) {
      const x = Math.random() * 128;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + Math.random() * 20 - 10, 256);
      ctx.stroke();
    }
  });
}

// Material factory
export const Materials = {
  brick: () => new THREE.MeshStandardMaterial({
    map: createBrickTexture(),
    roughness: 0.9,
    metalness: 0.0
  }),

  stone: () => new THREE.MeshStandardMaterial({
    map: createStoneTexture(),
    roughness: 0.8,
    metalness: 0.0
  }),

  cobblestone: () => new THREE.MeshStandardMaterial({
    map: createCobblestoneTexture(),
    roughness: 0.85,
    metalness: 0.0
  }),

  grass: () => new THREE.MeshStandardMaterial({
    map: createGrassTexture(),
    roughness: 0.9,
    metalness: 0.0
  }),

  asphalt: () => new THREE.MeshStandardMaterial({
    map: createAsphaltTexture(),
    roughness: 0.95,
    metalness: 0.0
  }),

  sidewalk: () => new THREE.MeshStandardMaterial({
    map: createSidewalkTexture(),
    roughness: 0.8,
    metalness: 0.0
  }),

  roof: () => new THREE.MeshStandardMaterial({
    map: createRoofTexture(),
    roughness: 0.85,
    metalness: 0.0
  }),

  plaster: () => new THREE.MeshStandardMaterial({
    map: createPlasterTexture(),
    roughness: 0.7,
    metalness: 0.0
  }),

  wood: () => new THREE.MeshStandardMaterial({
    map: createWoodTexture(),
    roughness: 0.8,
    metalness: 0.0
  }),

  bark: () => new THREE.MeshStandardMaterial({
    map: createBarkTexture(),
    roughness: 0.9,
    metalness: 0.0
  }),

  leaves: () => new THREE.MeshStandardMaterial({
    color: 0x228B22,
    roughness: 0.8,
    metalness: 0.0
  }),

  window: () => new THREE.MeshStandardMaterial({
    color: 0x87CEEB,
    roughness: 0.1,
    metalness: 0.3,
    transparent: true,
    opacity: 0.7
  }),

  door: () => new THREE.MeshStandardMaterial({
    color: 0x4a3728,
    roughness: 0.7,
    metalness: 0.1
  }),

  metal: () => new THREE.MeshStandardMaterial({
    color: 0x666666,
    roughness: 0.4,
    metalness: 0.8
  }),

  car: (color: number) => new THREE.MeshStandardMaterial({
    color: color,
    roughness: 0.3,
    metalness: 0.6
  })
};
