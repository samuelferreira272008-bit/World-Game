import * as THREE from 'three';

export interface ArenaTextures {
  groundAlbedo: THREE.CanvasTexture;
  groundBump: THREE.CanvasTexture;
  concreteAlbedo: THREE.CanvasTexture;
  crateAlbedo: THREE.CanvasTexture;
  hazardStripe: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  asphaltRoad: THREE.CanvasTexture;
  plazaStone: THREE.CanvasTexture;
  waterSurface: THREE.CanvasTexture;
  interiorTile: THREE.CanvasTexture;
  dispose: () => void;
}

export function createArenaTextures(maxAnisotropy: number, groundTint?: string): ArenaTextures {
  // 1. Gritty urban grass/earth base
  const groundCanvas = document.createElement('canvas');
  groundCanvas.width = 512;
  groundCanvas.height = 512;
  const gctx = groundCanvas.getContext('2d')!;
  gctx.fillStyle = groundTint || '#3b4a33';
  gctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const w = 2 + Math.random() * 10;
    const h = 2 + Math.random() * 6;
    gctx.fillStyle =
      i % 4 === 0
        ? 'rgba(26,34,20,0.16)'
        : i % 4 === 1
          ? 'rgba(72,90,56,0.14)'
          : i % 4 === 2
            ? 'rgba(58,64,48,0.12)'
            : 'rgba(98,108,76,0.09)';
    gctx.fillRect(x, y, w, h);
  }

  gctx.strokeStyle = 'rgba(20, 24, 18, 0.14)';
  gctx.lineWidth = 2;
  for (let p = 0; p <= 512; p += 128) {
    gctx.beginPath();
    gctx.moveTo(p, 0);
    gctx.lineTo(p, 512);
    gctx.stroke();
    gctx.beginPath();
    gctx.moveTo(0, p);
    gctx.lineTo(512, p);
    gctx.stroke();
  }

  const groundAlbedo = new THREE.CanvasTexture(groundCanvas);
  groundAlbedo.colorSpace = THREE.SRGBColorSpace;
  groundAlbedo.wrapS = THREE.RepeatWrapping;
  groundAlbedo.wrapT = THREE.RepeatWrapping;
  groundAlbedo.repeat.set(18, 18);
  groundAlbedo.anisotropy = maxAnisotropy;

  // 2. Ground Bump Map
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 256;
  bumpCanvas.height = 256;
  const bctx = bumpCanvas.getContext('2d')!;
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 800; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 90 + Math.floor(Math.random() * 80);
    bctx.fillStyle = `rgb(${v},${v},${v})`;
    bctx.fillRect(x, y, 3 + Math.random() * 5, 3 + Math.random() * 5);
  }
  const groundBump = new THREE.CanvasTexture(bumpCanvas);
  groundBump.wrapS = THREE.RepeatWrapping;
  groundBump.wrapT = THREE.RepeatWrapping;
  groundBump.repeat.set(18, 18);
  groundBump.anisotropy = maxAnisotropy;

  // 3. Weathered Concrete / Citadel Stone
  const concCanvas = document.createElement('canvas');
  concCanvas.width = 256;
  concCanvas.height = 256;
  const cctx = concCanvas.getContext('2d')!;
  cctx.fillStyle = '#5e615c';
  cctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 320; i++) {
    const shade = 74 + Math.floor(Math.random() * 36);
    cctx.fillStyle = `rgba(${shade},${shade},${shade - 4},0.25)`;
    cctx.fillRect(Math.random() * 256, Math.random() * 256, 8 + Math.random() * 16, 8 + Math.random() * 16);
  }
  cctx.strokeStyle = 'rgba(25,26,25,0.35)';
  cctx.lineWidth = 3;
  cctx.strokeRect(2, 2, 252, 252);
  const concreteAlbedo = new THREE.CanvasTexture(concCanvas);
  concreteAlbedo.colorSpace = THREE.SRGBColorSpace;
  concreteAlbedo.wrapS = THREE.RepeatWrapping;
  concreteAlbedo.wrapT = THREE.RepeatWrapping;
  concreteAlbedo.anisotropy = maxAnisotropy;

  // 4. Crate Planks
  const crateCanvas = document.createElement('canvas');
  crateCanvas.width = 256;
  crateCanvas.height = 256;
  const crctx = crateCanvas.getContext('2d')!;
  crctx.fillStyle = '#7c5836';
  crctx.fillRect(0, 0, 256, 256);
  crctx.strokeStyle = '#3f2915';
  crctx.lineWidth = 8;
  for (let y = 0; y < 256; y += 64) {
    crctx.strokeRect(0, y, 256, 64);
  }
  crctx.lineWidth = 14;
  crctx.strokeRect(7, 7, 242, 242);
  crctx.beginPath();
  crctx.moveTo(14, 14);
  crctx.lineTo(242, 242);
  crctx.stroke();
  const crateAlbedo = new THREE.CanvasTexture(crateCanvas);
  crateAlbedo.colorSpace = THREE.SRGBColorSpace;
  crateAlbedo.anisotropy = maxAnisotropy;

  // 5. Hazard Stripes
  const hazCanvas = document.createElement('canvas');
  hazCanvas.width = 128;
  hazCanvas.height = 128;
  const hctx = hazCanvas.getContext('2d')!;
  hctx.fillStyle = '#d97706';
  hctx.fillRect(0, 0, 128, 128);
  hctx.fillStyle = '#18181b';
  for (let i = -128; i < 256; i += 32) {
    hctx.beginPath();
    hctx.moveTo(i, 0);
    hctx.lineTo(i + 16, 0);
    hctx.lineTo(i + 144, 128);
    hctx.lineTo(i + 128, 128);
    hctx.closePath();
    hctx.fill();
  }
  const hazardStripe = new THREE.CanvasTexture(hazCanvas);
  hazardStripe.colorSpace = THREE.SRGBColorSpace;
  hazardStripe.wrapS = THREE.RepeatWrapping;
  hazardStripe.wrapT = THREE.RepeatWrapping;
  hazardStripe.anisotropy = maxAnisotropy;

  // 6. Soft Radial Contact Shadow Disc
  const shadCanvas = document.createElement('canvas');
  shadCanvas.width = 128;
  shadCanvas.height = 128;
  const sctx = shadCanvas.getContext('2d')!;
  const grad = sctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.34)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shadCanvas);

  // 7. Urban Asphalt Road with Sidewalk Curbs & Dashed Lane Markings
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 256;
  roadCanvas.height = 256;
  const rctx = roadCanvas.getContext('2d')!;
  rctx.fillStyle = '#25282c';
  rctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 700; i++) {
    const shade = 30 + Math.floor(Math.random() * 24);
    rctx.fillStyle = `rgba(${shade},${shade + 2},${shade + 5},0.28)`;
    rctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  // Sidewalk border edges
  rctx.fillStyle = '#6c706b';
  rctx.fillRect(0, 0, 20, 256);
  rctx.fillRect(236, 0, 20, 256);
  rctx.fillStyle = '#3f4346';
  rctx.fillRect(20, 0, 4, 256);
  rctx.fillRect(232, 0, 4, 256);
  // Center dashed yellow/amber divider
  rctx.fillStyle = '#e5a93c';
  for (let y = 12; y < 256; y += 48) {
    rctx.fillRect(125, y, 6, 26);
  }
  const asphaltRoad = new THREE.CanvasTexture(roadCanvas);
  asphaltRoad.colorSpace = THREE.SRGBColorSpace;
  asphaltRoad.wrapS = THREE.RepeatWrapping;
  asphaltRoad.wrapT = THREE.RepeatWrapping;
  asphaltRoad.anisotropy = maxAnisotropy;

  // 8. Dealaris Cobblestone Plaza Stone
  const plazaCanvas = document.createElement('canvas');
  plazaCanvas.width = 256;
  plazaCanvas.height = 256;
  const pctx = plazaCanvas.getContext('2d')!;
  pctx.fillStyle = '#9b917d';
  pctx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const offset = row % 2 === 0 ? 0 : 16;
      const x = (col * 32 + offset) % 256;
      const y = row * 32;
      const tone = 136 + ((row * 7 + col * 13) % 26);
      pctx.fillStyle = `rgb(${tone},${tone - 8},${tone - 22})`;
      pctx.fillRect(x + 2, y + 2, 28, 28);
      pctx.strokeStyle = 'rgba(42,38,32,0.28)';
      pctx.lineWidth = 2;
      pctx.strokeRect(x + 1, y + 1, 30, 30);
    }
  }
  const plazaStone = new THREE.CanvasTexture(plazaCanvas);
  plazaStone.colorSpace = THREE.SRGBColorSpace;
  plazaStone.wrapS = THREE.RepeatWrapping;
  plazaStone.wrapT = THREE.RepeatWrapping;
  plazaStone.anisotropy = maxAnisotropy;

  // 9. Animated River & Coastal Water Surface
  const waterCanvas = document.createElement('canvas');
  waterCanvas.width = 256;
  waterCanvas.height = 256;
  const wctx = waterCanvas.getContext('2d')!;
  wctx.fillStyle = '#1b5f7a';
  wctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 180; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    wctx.fillStyle = i % 2 === 0 ? 'rgba(56, 189, 248, 0.16)' : 'rgba(12, 74, 110, 0.28)';
    wctx.fillRect(x, y, 16 + Math.random() * 28, 3 + Math.random() * 5);
  }
  const waterSurface = new THREE.CanvasTexture(waterCanvas);
  waterSurface.colorSpace = THREE.SRGBColorSpace;
  waterSurface.wrapS = THREE.RepeatWrapping;
  waterSurface.wrapT = THREE.RepeatWrapping;
  waterSurface.repeat.set(6, 6);
  waterSurface.anisotropy = maxAnisotropy;

  // 10. Interior Hardwood / Checkered Floor
  const intCanvas = document.createElement('canvas');
  intCanvas.width = 256;
  intCanvas.height = 256;
  const ictx = intCanvas.getContext('2d')!;
  ictx.fillStyle = '#6f4e37';
  ictx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    ictx.fillStyle = y % 64 === 0 ? '#78543a' : '#65452e';
    ictx.fillRect(0, y, 256, 30);
    ictx.fillStyle = '#3b2618';
    ictx.fillRect(0, y + 30, 256, 2);
  }
  const interiorTile = new THREE.CanvasTexture(intCanvas);
  interiorTile.colorSpace = THREE.SRGBColorSpace;
  interiorTile.wrapS = THREE.RepeatWrapping;
  interiorTile.wrapT = THREE.RepeatWrapping;
  interiorTile.repeat.set(3, 3);
  interiorTile.anisotropy = maxAnisotropy;

  return {
    groundAlbedo,
    groundBump,
    concreteAlbedo,
    crateAlbedo,
    hazardStripe,
    contactShadow,
    asphaltRoad,
    plazaStone,
    waterSurface,
    interiorTile,
    dispose: () => {
      groundAlbedo.dispose();
      groundBump.dispose();
      concreteAlbedo.dispose();
      crateAlbedo.dispose();
      hazardStripe.dispose();
      contactShadow.dispose();
      asphaltRoad.dispose();
      plazaStone.dispose();
      waterSurface.dispose();
      interiorTile.dispose();
    },
  };
}
