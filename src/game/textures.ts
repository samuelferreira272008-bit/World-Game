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
  roofShingles: THREE.CanvasTexture;
  dispose: () => void;
}

export function createArenaTextures(maxAnisotropy: number, groundTint?: string): ArenaTextures {
  // 1. Clean stylized low-poly sunlit turf (Kenney / TF2 inspired, zero muddy grids)
  const groundCanvas = document.createElement('canvas');
  groundCanvas.width = 512;
  groundCanvas.height = 512;
  const gctx = groundCanvas.getContext('2d')!;
  gctx.fillStyle = groundTint || '#69a84f';
  gctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 900; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const w = 6 + Math.random() * 18;
    const h = 4 + Math.random() * 10;
    gctx.fillStyle =
      i % 3 === 0
        ? 'rgba(138, 198, 96, 0.22)'
        : i % 3 === 1
          ? 'rgba(82, 138, 56, 0.16)'
          : 'rgba(164, 212, 114, 0.14)';
    gctx.fillRect(x, y, w, h);
  }

  // Subtle stylized grass blade clusters
  gctx.fillStyle = 'rgba(72, 124, 48, 0.24)';
  for (let i = 0; i < 240; i++) {
    const x = Math.random() * 504;
    const y = Math.random() * 504;
    gctx.fillRect(x, y, 2, 7);
    gctx.fillRect(x + 4, y + 2, 2, 5);
  }

  const groundAlbedo = new THREE.CanvasTexture(groundCanvas);
  groundAlbedo.colorSpace = THREE.SRGBColorSpace;
  groundAlbedo.wrapS = THREE.RepeatWrapping;
  groundAlbedo.wrapT = THREE.RepeatWrapping;
  groundAlbedo.repeat.set(20, 20);
  groundAlbedo.anisotropy = maxAnisotropy;

  // 2. Soft Ground Micro-Bump Map
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 256;
  bumpCanvas.height = 256;
  const bctx = bumpCanvas.getContext('2d')!;
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 360; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 114 + Math.floor(Math.random() * 28);
    bctx.fillStyle = `rgb(${v},${v},${v})`;
    bctx.fillRect(x, y, 6 + Math.random() * 10, 6 + Math.random() * 10);
  }
  const groundBump = new THREE.CanvasTexture(bumpCanvas);
  groundBump.wrapS = THREE.RepeatWrapping;
  groundBump.wrapT = THREE.RepeatWrapping;
  groundBump.repeat.set(20, 20);
  groundBump.anisotropy = maxAnisotropy;

  // 3. Clean Warm Limestone / Plaster Concrete (great for tinting house walls & industrial pads)
  const concCanvas = document.createElement('canvas');
  concCanvas.width = 256;
  concCanvas.height = 256;
  const cctx = concCanvas.getContext('2d')!;
  cctx.fillStyle = '#dbd5c9';
  cctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 180; i++) {
    const shade = 206 + Math.floor(Math.random() * 24);
    cctx.fillStyle = `rgba(${shade},${shade - 4},${shade - 10},0.22)`;
    cctx.fillRect(Math.random() * 256, Math.random() * 256, 10 + Math.random() * 20, 10 + Math.random() * 20);
  }
  cctx.strokeStyle = 'rgba(110, 102, 92, 0.14)';
  cctx.lineWidth = 2;
  cctx.strokeRect(2, 2, 252, 252);
  const concreteAlbedo = new THREE.CanvasTexture(concCanvas);
  concreteAlbedo.colorSpace = THREE.SRGBColorSpace;
  concreteAlbedo.wrapS = THREE.RepeatWrapping;
  concreteAlbedo.wrapT = THREE.RepeatWrapping;
  concreteAlbedo.anisotropy = maxAnisotropy;

  // 4. Clean Warm Wood Crate Planks
  const crateCanvas = document.createElement('canvas');
  crateCanvas.width = 256;
  crateCanvas.height = 256;
  const crctx = crateCanvas.getContext('2d')!;
  crctx.fillStyle = '#c98e54';
  crctx.fillRect(0, 0, 256, 256);
  crctx.strokeStyle = '#754722';
  crctx.lineWidth = 6;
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

  // 5. Crisp Hazard Stripes
  const hazCanvas = document.createElement('canvas');
  hazCanvas.width = 128;
  hazCanvas.height = 128;
  const hctx = hazCanvas.getContext('2d')!;
  hctx.fillStyle = '#f59e0b';
  hctx.fillRect(0, 0, 128, 128);
  hctx.fillStyle = '#27272a';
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
  const grad = sctx.createRadialGradient(64, 64, 6, 64, 64, 58);
  grad.addColorStop(0, 'rgba(12, 14, 16, 0.56)');
  grad.addColorStop(0.58, 'rgba(12, 14, 16, 0.24)');
  grad.addColorStop(1, 'rgba(12, 14, 16, 0)');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shadCanvas);

  // 7. Clean Stylized Urban Asphalt Road with Bright Curbs & Crisp Yellow Dashes
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 256;
  roadCanvas.height = 256;
  const rctx = roadCanvas.getContext('2d')!;
  rctx.fillStyle = '#484e57';
  rctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 360; i++) {
    const shade = 66 + Math.floor(Math.random() * 18);
    rctx.fillStyle = `rgba(${shade},${shade + 3},${shade + 7},0.22)`;
    rctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  // Clean cream-stone sidewalks & beveled curb
  rctx.fillStyle = '#d4cfc5';
  rctx.fillRect(0, 0, 24, 256);
  rctx.fillRect(232, 0, 24, 256);
  rctx.fillStyle = '#a39d92';
  rctx.fillRect(22, 0, 5, 256);
  rctx.fillRect(229, 0, 5, 256);
  // Crisp white shoulder lines
  rctx.fillStyle = 'rgba(248, 250, 252, 0.65)';
  rctx.fillRect(32, 0, 3, 256);
  rctx.fillRect(221, 0, 3, 256);
  // Center dashed golden divider
  rctx.fillStyle = '#fbbf24';
  for (let y = 12; y < 256; y += 48) {
    rctx.fillRect(125, y, 6, 26);
  }
  const asphaltRoad = new THREE.CanvasTexture(roadCanvas);
  asphaltRoad.colorSpace = THREE.SRGBColorSpace;
  asphaltRoad.wrapS = THREE.RepeatWrapping;
  asphaltRoad.wrapT = THREE.RepeatWrapping;
  asphaltRoad.anisotropy = maxAnisotropy;

  // 8. Bright Sunlit Sandstone / Travertine Plaza Cobblestones
  const plazaCanvas = document.createElement('canvas');
  plazaCanvas.width = 256;
  plazaCanvas.height = 256;
  const pctx = plazaCanvas.getContext('2d')!;
  pctx.fillStyle = '#cfc4ae';
  pctx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const offset = row % 2 === 0 ? 0 : 16;
      const x = (col * 32 + offset) % 256;
      const y = row * 32;
      const tone = 204 + ((row * 7 + col * 13) % 24);
      pctx.fillStyle = `rgb(${tone},${tone - 9},${tone - 22})`;
      pctx.fillRect(x + 2, y + 2, 28, 28);
      pctx.strokeStyle = 'rgba(130, 118, 98, 0.28)';
      pctx.lineWidth = 2;
      pctx.strokeRect(x + 1, y + 1, 30, 30);
    }
  }
  const plazaStone = new THREE.CanvasTexture(plazaCanvas);
  plazaStone.colorSpace = THREE.SRGBColorSpace;
  plazaStone.wrapS = THREE.RepeatWrapping;
  plazaStone.wrapT = THREE.RepeatWrapping;
  plazaStone.repeat.set(3, 3);
  plazaStone.anisotropy = maxAnisotropy;

  // 9. Vibrant Turquoise Stylized River & Lake Surface
  const waterCanvas = document.createElement('canvas');
  waterCanvas.width = 256;
  waterCanvas.height = 256;
  const wctx = waterCanvas.getContext('2d')!;
  wctx.fillStyle = '#2694c4';
  wctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 140; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    wctx.fillStyle = i % 2 === 0 ? 'rgba(186, 230, 253, 0.28)' : 'rgba(14, 116, 144, 0.24)';
    wctx.fillRect(x, y, 18 + Math.random() * 32, 3 + Math.random() * 5);
  }
  const waterSurface = new THREE.CanvasTexture(waterCanvas);
  waterSurface.colorSpace = THREE.SRGBColorSpace;
  waterSurface.wrapS = THREE.RepeatWrapping;
  waterSurface.wrapT = THREE.RepeatWrapping;
  waterSurface.repeat.set(7, 5);
  waterSurface.anisotropy = maxAnisotropy;

  // 10. Bright Warm Honey-Oak Interior Hardwood Floor
  const intCanvas = document.createElement('canvas');
  intCanvas.width = 256;
  intCanvas.height = 256;
  const ictx = intCanvas.getContext('2d')!;
  ictx.fillStyle = '#b68452';
  ictx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    ictx.fillStyle = y % 64 === 0 ? '#c28e59' : '#ab7949';
    ictx.fillRect(0, y, 256, 30);
    ictx.fillStyle = '#754e2b';
    ictx.fillRect(0, y + 30, 256, 2);
  }
  const interiorTile = new THREE.CanvasTexture(intCanvas);
  interiorTile.colorSpace = THREE.SRGBColorSpace;
  interiorTile.wrapS = THREE.RepeatWrapping;
  interiorTile.wrapT = THREE.RepeatWrapping;
  interiorTile.repeat.set(3, 3);
  interiorTile.anisotropy = maxAnisotropy;

  // 11. Clean Stylized Roof Shingles (grayscale so tinting with roofColor stays crisp)
  const roofCanvas = document.createElement('canvas');
  roofCanvas.width = 256;
  roofCanvas.height = 256;
  const rfctx = roofCanvas.getContext('2d')!;
  rfctx.fillStyle = '#e5e5e5';
  rfctx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    rfctx.fillStyle = row % 2 === 0 ? '#ececec' : '#dedede';
    rfctx.fillRect(0, y, 256, 30);
    rfctx.fillStyle = 'rgba(40,40,40,0.22)';
    rfctx.fillRect(0, y + 30, 256, 2);
    for (let col = 0; col < 4; col++) {
      const sx = ((col * 64) + (row % 2 === 0 ? 0 : 32)) % 256;
      rfctx.fillRect(sx, y, 2, 30);
    }
  }
  const roofShingles = new THREE.CanvasTexture(roofCanvas);
  roofShingles.colorSpace = THREE.SRGBColorSpace;
  roofShingles.wrapS = THREE.RepeatWrapping;
  roofShingles.wrapT = THREE.RepeatWrapping;
  roofShingles.repeat.set(3, 3);
  roofShingles.anisotropy = maxAnisotropy;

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
    roofShingles,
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
      roofShingles.dispose();
    },
  };
}
