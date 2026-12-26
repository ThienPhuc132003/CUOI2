import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

// =============================================================================
// 1. DESIGN METADATA (Exact Round 1 Approved Artworks — 70 x 60 mm / 70 x 30 mm)
// =============================================================================
const VARIANTS = {
  A: {
    code: 'A',
    name: 'Long Phụng Sum Vầy',
    shortLabel: 'Phương án A · Long Phụng Sum Vầy',
    edgeTint: 0x6b1116,
    source: 'Rồng thời Lý & Bảo vật Quốc gia Lá đề chim phượng Hoàng thành Thăng Long (TK XI–XII, BT Lịch sử Quốc gia).',
    layout: 'Đối xứng bao ôm — hai linh vật đối diện giao cảm qua khoảng âm trung tâm đặt tên Trịnh Văn Thiên Phúc & Nguyễn Trần Đông Nhi.',
    backStory: 'Thuần hình minh họa: Lá đề Thăng Long kết sợi mây–rồng, dải lông phượng và nhịp cành dương liễu.',
    typography: 'Playfair Display (tên chính 10.5 pt) & Be Vietnam Pro · Dấu tiếng Việt rõ nét ở khổ thật 70 × 30 mm.'
  },
  B: {
    code: 'B',
    name: 'Trầu Cau Kết Duyên',
    shortLabel: 'Phương án B · Trầu Cau Kết Duyên',
    edgeTint: 0x761916,
    source: 'Chứng tích vật chất Trầu Cau trong nghi lễ cưới hỏi Việt Nam (BT Lịch sử Quốc gia): trầu têm cánh phượng, cau bổ tư, cơi trầu.',
    layout: 'Bất đối xứng biên tập 37/63 — lá trầu giấu dáng cánh phượng dẫn mắt sang ô giấy dó ngà góc triện cổ chữ đỏ son.',
    backStory: 'Thuần hình minh họa: Cơi trầu tròn viền đất nung chứa đôi miếng trầu cánh phượng hướng tâm và đôi nhành dương liễu.',
    typography: 'Lora (tên chính 10.3 pt) & Be Vietnam Pro · Chữ đỏ son trên nền giấy dó ngà cho tương phản cao nhất.'
  },
  C: {
    code: 'C',
    name: 'Dưới Một Mái Nhà',
    shortLabel: 'Phương án C · Dưới Một Mái Nhà',
    edgeTint: 0x5c1515,
    source: 'Vật liệu kiến trúc Hoàng thành Thăng Long (ngói mũi hài / ngói ống diềm mái đất nung thời Lý) kết hợp họa cảm Dương Liễu.',
    layout: 'Nếp gập 30 mm hóa thành đường nóc mái chạy liền hai mặt; dưới mái hiên là hai cột tên song hành ngang hàng.',
    backStory: 'Thuần hình minh họa: Ô cửa cổ nhìn ra nhành dương liễu rủ qua mái ngói cong soi vầng trăng tròn viên mãn.',
    typography: 'Spectral (tên chính 11.2 pt lớn nhất trong 3 mẫu) & Be Vietnam Pro · Hai tên tuyệt đối bình đẳng.'
  }
};

// Physical dimensions in scene units (1 unit = 10 mm = 1 cm)
const CARD_W = 7.0;          // 70 mm
const HALF_H = 3.0;          // 30 mm each face (total 60 mm unfolded)
const SPINE_ARC = 0.28;      // 2.8 mm curved crease band -> fold thickness gap = 2 * (0.28 / pi) = 1.78 mm
const PAPER_THICK = 0.036;   // 0.36 mm (~300 gsm fine uncoated cotton paper)
const POUCH_TOP_Y = 3.95;    // Vertical seat of the folded card when straddling the pouch

// =============================================================================
// 2. PROCEDURAL SURFACE MAPS (Cotton paper grain, cookie crumb, heat-seal crimp, safe-zone overlay)
// =============================================================================
function makePaperBumpTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(256, 256);
  // Deterministic subtle uncoated cotton paper grain
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.floor(118 + rand() * 24);
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  // Subtle fiber streaks
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 90; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 18, y + (rand() - 0.5) * 18);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.5, 3.0);
  return tex;
}

function makeSafeZoneTexture() {
  // Exact 70 x 60 mm technical overlay (1400 x 1200 px -> 20 px/mm, 3 mm = 60 px!)
  const c = document.createElement('canvas');
  c.width = 1400;
  c.height = 1200;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 1400, 1200);

  // Horizontal fold crease at y = 600 (30 mm)
  ctx.strokeStyle = 'rgba(255, 232, 92, 0.92)';
  ctx.lineWidth = 4;
  ctx.setLineDash([18, 12]);
  ctx.beginPath();
  ctx.moveTo(0, 600);
  ctx.lineTo(1400, 600);
  ctx.stroke();

  // 3 mm safe margin boxes (60 px inset from every trim edge AND from the 30 mm fold line)
  ctx.strokeStyle = 'rgba(90, 240, 255, 0.88)';
  ctx.lineWidth = 3.5;
  ctx.setLineDash([14, 10]);
  ctx.strokeRect(60, 60, 1280, 480);   // Back safe zone (top half)
  ctx.strokeRect(60, 660, 1280, 480);  // Front safe zone (bottom half)

  // Tiny unobtrusive edge labels
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(90, 240, 255, 0.95)';
  ctx.font = '600 22px "Be Vietnam Pro", sans-serif';
  ctx.fillText('VÙNG AN TOÀN 3 MM', 78, 694);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCookieBumpTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(256, 256);
  let seed = 4207;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.floor(85 + rand() * 85);
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function makeCrimpBumpTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  for (let x = 0; x < 256; x++) {
    const wave = Math.floor(128 + 110 * Math.sin((x / 256) * Math.PI * 36));
    ctx.fillStyle = `rgb(${wave},${wave},${wave})`;
    ctx.fillRect(x, 0, 1, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// =============================================================================
// 3. ARTICULATED 3D FOLDED CARD BUILDER (Zero-stretch arc-length spine!)
// =============================================================================
function createFoldedCardAssembly(paperBump, safeZoneTex) {
  const group = new THREE.Group();

  // Build non-uniform vertical arc-length stations s in [-HALF_H, +HALF_H]
  // Dense in the curved spine [-SPINE_ARC/2, +SPINE_ARC/2] for buttery-smooth folding!
  const stations = [];
  const halfSpine = SPINE_ARC / 2;
  const legSegs = 6;
  const spineSegs = 16;

  // Bottom leg (Front upright face: s from -3.0 to -0.14)
  for (let i = 0; i < legSegs; i++) {
    stations.push(-HALF_H + (HALF_H - halfSpine) * (i / legSegs));
  }
  // Curved fold spine (s from -0.14 to +0.14)
  for (let i = 0; i <= spineSegs; i++) {
    stations.push(-halfSpine + SPINE_ARC * (i / spineSegs));
  }
  // Top leg (Back 180-rotated face: s from +0.14 to +3.0)
  for (let i = 1; i <= legSegs; i++) {
    stations.push(halfSpine + (HALF_H - halfSpine) * (i / legSegs));
  }

  const cols = 32;
  const rows = stations.length - 1;
  const vCount = (cols + 1) * (rows + 1);

  // Create indexed plane topology for outer printed skin, inner cream paper, and overlay
  function makeSheetGeometry(flipWinding) {
    const geom = new THREE.BufferGeometry();
    const pos = new Float32Array(vCount * 3);
    const nrm = new Float32Array(vCount * 3);
    const uvs = new Float32Array(vCount * 2);

    let k = 0;
    for (let r = 0; r <= rows; r++) {
      const s = stations[r];
      const v = (s + HALF_H) / (2 * HALF_H); // 0 at bottom of Front, 0.5 at crease, 1 at top of Back
      for (let c = 0; c <= cols; c++) {
        const u = c / cols;
        uvs[k * 2] = u;
        uvs[k * 2 + 1] = v;
        k++;
      }
    }

    const indices = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const a = r * (cols + 1) + c;
        const b = a + 1;
        const d = (r + 1) * (cols + 1) + c;
        const e = d + 1;
        if (!flipWinding) {
          indices.push(a, b, d, b, e, d);
        } else {
          indices.push(a, d, b, b, d, e);
        }
      }
    }

    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geom.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    return geom;
  }

  // Rim/cut-edge geometry stitching outer skin & inner cream core around all 4 edges
  function makeRimGeometry() {
    // 2*(rows+1) + 2*(cols+1) quad pairs along perimeter
    const segTotal = rows * 2 + cols * 2;
    const geom = new THREE.BufferGeometry();
    const pos = new Float32Array(segTotal * 4 * 3);
    const indices = [];
    for (let i = 0; i < segTotal; i++) {
      const base = i * 4;
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
    geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geom.setIndex(indices);
    return geom;
  }

  const outerGeom = makeSheetGeometry(false);
  const innerGeom = makeSheetGeometry(true);
  const overlayGeom = makeSheetGeometry(false);
  const rimGeom = makeRimGeometry();

  const outerMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.84,
    metalness: 0.0,
    bumpMap: paperBump,
    bumpScale: 0.0045
  });

  const innerMat = new THREE.MeshStandardMaterial({
    color: 0xf4ede0, // Natural warm uncoated cotton paper back
    roughness: 0.92,
    metalness: 0.0,
    bumpMap: paperBump,
    bumpScale: 0.005
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xebe2d2,
    roughness: 0.9,
    metalness: 0.0
  });

  const overlayMat = new THREE.MeshBasicMaterial({
    map: safeZoneTex,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1
  });

  const outerMesh = new THREE.Mesh(outerGeom, outerMat);
  outerMesh.castShadow = true;
  outerMesh.receiveShadow = true;

  const innerMesh = new THREE.Mesh(innerGeom, innerMat);
  innerMesh.castShadow = true;
  innerMesh.receiveShadow = true;

  const rimMesh = new THREE.Mesh(rimGeom, rimMat);

  const overlayMesh = new THREE.Mesh(overlayGeom, overlayMat);
  overlayMesh.visible = false;

  group.add(outerMesh, innerMesh, rimMesh, overlayMesh);

  // Evaluate arc-length preserving fold profile at angle deg in [0..180]
  function evalProfile(s, rad) {
    if (rad < 0.0015) {
      return { y: s, z: 0, ny: 0, nz: 1 };
    }
    const R = SPINE_ARC / rad;
    const halfS = SPINE_ARC / 2;

    if (s <= -halfS) {
      return { y: s, z: R, ny: 0, nz: 1 };
    }
    if (s < halfS) {
      const a = ((s + halfS) / SPINE_ARC) * rad;
      return {
        y: -halfS + R * Math.sin(a),
        z: R * Math.cos(a),
        ny: Math.sin(a),
        nz: Math.cos(a)
      };
    }
    const d = s - halfS;
    const endY = -halfS + R * Math.sin(rad);
    const endZ = R * Math.cos(rad);
    return {
      y: endY + d * Math.cos(rad),
      z: endZ - d * Math.sin(rad),
      ny: Math.sin(rad),
      nz: Math.cos(rad)
    };
  }

  function setFoldAngleDeg(deg) {
    const rad = THREE.MathUtils.degToRad(THREE.MathUtils.clamp(deg, 0, 180));
    const prof = stations.map((s) => evalProfile(s, rad));

    // Compute profile bounding box in Y & Z to keep card naturally centered around its anchor!
    let minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const p of prof) {
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
      if (p.z < minZ) minZ = p.z;
      if (p.z > maxZ) maxZ = p.z;
    }
    const midY = (minY + maxY) * 0.5;
    const midZ = (minZ + maxZ) * 0.5;

    const halfT = PAPER_THICK * 0.5;
    const ovOff = halfT + 0.006;

    const oPos = outerGeom.attributes.position.array;
    const oNrm = outerGeom.attributes.normal.array;
    const iPos = innerGeom.attributes.position.array;
    const iNrm = innerGeom.attributes.normal.array;
    const vPos = overlayGeom.attributes.position.array;
    const vNrm = overlayGeom.attributes.normal.array;

    let k = 0;
    for (let r = 0; r <= rows; r++) {
      const p = prof[r];
      const py = p.y - midY;
      const pz = p.z - midZ;
      for (let c = 0; c <= cols; c++) {
        const x = -CARD_W * 0.5 + CARD_W * (c / cols);
        const idx = k * 3;

        oPos[idx] = x;
        oPos[idx + 1] = py + p.ny * halfT;
        oPos[idx + 2] = pz + p.nz * halfT;
        oNrm[idx] = 0;
        oNrm[idx + 1] = p.ny;
        oNrm[idx + 2] = p.nz;

        iPos[idx] = x;
        iPos[idx + 1] = py - p.ny * halfT;
        iPos[idx + 2] = pz - p.nz * halfT;
        iNrm[idx] = 0;
        iNrm[idx + 1] = -p.ny;
        iNrm[idx + 2] = -p.nz;

        vPos[idx] = x;
        vPos[idx + 1] = py + p.ny * ovOff;
        vPos[idx + 2] = pz + p.nz * ovOff;
        vNrm[idx] = 0;
        vNrm[idx + 1] = p.ny;
        vNrm[idx + 2] = p.nz;

        k++;
      }
    }

    // Update rim perimeter quads
    const rPos = rimGeom.attributes.position.array;
    let q = 0;
    const pushQuad = (ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz) => {
      const base = q * 12;
      rPos[base] = ax; rPos[base + 1] = ay; rPos[base + 2] = az;
      rPos[base + 3] = bx; rPos[base + 4] = by; rPos[base + 5] = bz;
      rPos[base + 6] = cx; rPos[base + 7] = cy; rPos[base + 8] = cz;
      rPos[base + 9] = dx; rPos[base + 10] = dy; rPos[base + 11] = dz;
      q++;
    };
    const getPt = (arr, r, c) => {
      const i = (r * (cols + 1) + c) * 3;
      return [arr[i], arr[i + 1], arr[i + 2]];
    };
    // Left edge (c=0) & Right edge (c=cols)
    for (let r = 0; r < rows; r++) {
      const o0 = getPt(oPos, r, 0), o1 = getPt(oPos, r + 1, 0);
      const i0 = getPt(iPos, r, 0), i1 = getPt(iPos, r + 1, 0);
      pushQuad(i0[0], i0[1], i0[2], o0[0], o0[1], o0[2], i1[0], i1[1], i1[2], o1[0], o1[1], o1[2]);

      const ro0 = getPt(oPos, r, cols), ro1 = getPt(oPos, r + 1, cols);
      const ri0 = getPt(iPos, r, cols), ri1 = getPt(iPos, r + 1, cols);
      pushQuad(ro0[0], ro0[1], ro0[2], ri0[0], ri0[1], ri0[2], ro1[0], ro1[1], ro1[2], ri1[0], ri1[1], ri1[2]);
    }
    // Bottom edge (r=0) & Top edge (r=rows)
    for (let c = 0; c < cols; c++) {
      const o0 = getPt(oPos, 0, c), o1 = getPt(oPos, 0, c + 1);
      const i0 = getPt(iPos, 0, c), i1 = getPt(iPos, 0, c + 1);
      pushQuad(o0[0], o0[1], o0[2], o1[0], o1[1], o1[2], i0[0], i0[1], i0[2], i1[0], i1[1], i1[2]);

      const to0 = getPt(oPos, rows, c), to1 = getPt(oPos, rows, c + 1);
      const ti0 = getPt(iPos, rows, c), ti1 = getPt(iPos, rows, c + 1);
      pushQuad(ti0[0], ti0[1], ti0[2], ti1[0], ti1[1], ti1[2], to0[0], to0[1], to0[2], to1[0], to1[1], to1[2]);
    }

    outerGeom.attributes.position.needsUpdate = true;
    outerGeom.attributes.normal.needsUpdate = true;
    innerGeom.attributes.position.needsUpdate = true;
    innerGeom.attributes.normal.needsUpdate = true;
    overlayGeom.attributes.position.needsUpdate = true;
    overlayGeom.attributes.normal.needsUpdate = true;
    rimGeom.attributes.position.needsUpdate = true;
    rimGeom.computeVertexNormals();
  }

  return {
    group,
    outerMat,
    overlayMesh,
    setFoldAngleDeg
  };
}

// =============================================================================
// 4. 3D FROSTED OPP POUCH + 3D SCULPTED SONG HỶ (囍) COOKIE + OPTIONAL STAPLES
// =============================================================================
function createSongHyCookie(cookieBump) {
  const cookieGroup = new THREE.Group();
  const cookieMat = new THREE.MeshStandardMaterial({
    color: 0x8f403c, // Matte red-velvet cocoa baked cookie matching 02-Tui-banh.png
    roughness: 0.90,
    metalness: 0.0,
    bumpMap: cookieBump,
    bumpScale: 0.045
  });

  // Helper to add softly beveled cookie bars forming a symmetrical Song Hỷ (囍) motif
  const extrudeSettings = {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.055,
    bevelSegments: 3
  };

  function addBar(cx, cy, w, h) {
    const hw = w / 2, hh = h / 2, r = Math.min(hw, hh) * 0.35;
    const sh = new THREE.Shape();
    sh.moveTo(-hw + r, -hh);
    sh.lineTo(hw - r, -hh);
    sh.quadraticCurveTo(hw, -hh, hw, -hh + r);
    sh.lineTo(hw, hh - r);
    sh.quadraticCurveTo(hw, hh, hw - r, hh);
    sh.lineTo(-hw + r, hh);
    sh.quadraticCurveTo(-hw, hh, -hw, hh - r);
    sh.lineTo(-hw, -hh + r);
    sh.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
    const geom = new THREE.ExtrudeGeometry(sh, extrudeSettings);
    geom.center();
    const m = new THREE.Mesh(geom, cookieMat);
    m.position.set(cx, cy, 0);
    m.castShadow = true;
    m.receiveShadow = true;
    cookieGroup.add(m);
  }

  // Left & Right twin 喜 characters fused along the central horizontal bars
  for (const sx of [-1.02, 1.02]) {
    // Upper cross & crown
    addBar(sx, 1.72, 1.55, 0.34);
    addBar(sx, 1.48, 0.36, 1.15);
    addBar(sx, 1.14, 1.25, 0.32);
    // Upper mouth (口)
    addBar(sx, 0.62, 1.32, 0.28);
    addBar(sx, 0.16, 1.32, 0.28);
    addBar(sx - 0.52, 0.39, 0.28, 0.72);
    addBar(sx + 0.52, 0.39, 0.28, 0.72);
    // Mid vertical pillars connecting upper & lower
    addBar(sx - 0.36, -0.24, 0.28, 0.55);
    addBar(sx + 0.36, -0.24, 0.28, 0.55);
    // Lower mouth (口)
    addBar(sx, -1.04, 1.42, 0.30);
    addBar(sx, -1.78, 1.42, 0.30);
    addBar(sx - 0.56, -1.41, 0.30, 1.00);
    addBar(sx + 0.56, -1.41, 0.30, 1.00);
  }
  // Shared continuous central horizontal belt linking both 喜 halves into one sturdy cookie!
  addBar(0, -0.58, 4.15, 0.38);
  addBar(0, 0.38, 1.05, 0.30);
  addBar(0, -1.42, 1.05, 0.30);

  cookieGroup.scale.setScalar(0.95);
  return cookieGroup;
}

function createCookiePouchAssembly(cookieBump, crimpBump) {
  const pouchGroup = new THREE.Group();

  // 1. Sculpted 3D Song Hỷ Cookie inside the pouch
  const cookie = createSongHyCookie(cookieBump);
  cookie.position.set(0, -1.35, 0);
  pouchGroup.add(cookie);

  // 2. Frosted Semi-Translucent Pillowed OPP Plastic Bag
  const bagW = 7.05;
  const bagH = 8.4;
  const bagGeom = new THREE.BoxGeometry(bagW, bagH, 0.92, 24, 28, 4);
  const pos = bagGeom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = x / (bagW * 0.5); // -1..1
    const ny = y / (bagH * 0.5); // -1..1
    // Bag flattens to thin heat-seal edges on left/right (|nx|>0.84), bottom (ny<-0.86), and top mouth (ny>0.82)
    const fx = Math.max(0, 1 - Math.pow(Math.abs(nx) / 0.92, 3.2));
    const fyTop = ny > 0.72 ? Math.max(0, 1 - (ny - 0.72) / 0.28) : 1;
    const fyBot = ny < -0.82 ? Math.max(0, 1 - (-0.82 - ny) / 0.18) : 1;
    const puff = Math.max(0.055, fx * fyTop * fyBot);
    // Extra subtle pillow curve around cookie center
    const cookiePuff = Math.exp(-(nx * nx * 1.6 + Math.pow(ny + 0.08, 2) * 1.9)) * 0.34;
    pos.setZ(i, z * (puff * 0.92 + cookiePuff));
  }
  bagGeom.computeVertexNormals();

  const frostedMat = new THREE.MeshPhysicalMaterial({
    color: 0xf7f5f0,
    roughness: 0.34,
    metalness: 0.0,
    transmission: 0.58,
    thickness: 0.18,
    ior: 1.46,
    transparent: true,
    opacity: 0.74,
    clearcoat: 0.28,
    clearcoatRoughness: 0.24,
    side: THREE.DoubleSide
  });

  const bagMesh = new THREE.Mesh(bagGeom, frostedMat);
  bagMesh.position.set(0, -1.25, 0);
  bagMesh.castShadow = true;
  bagMesh.receiveShadow = true;
  pouchGroup.add(bagMesh);

  // Subtle crimped heat-seal bottom strip (like real OPP cookie pouches!)
  const sealGeom = new THREE.PlaneGeometry(bagW, 0.58);
  const sealMat = new THREE.MeshPhysicalMaterial({
    color: 0xfbfaf7,
    roughness: 0.42,
    metalness: 0.0,
    transparent: true,
    opacity: 0.62,
    bumpMap: crimpBump,
    bumpScale: 0.03,
    side: THREE.DoubleSide
  });
  const sealMesh = new THREE.Mesh(sealGeom, sealMat);
  sealMesh.position.set(0, -5.22, 0.032);
  pouchGroup.add(sealMesh);

  // Side heat-seal translucent flanges
  const sideFlangeGeom = new THREE.PlaneGeometry(0.32, bagH - 0.4);
  const sideFlangeMat = new THREE.MeshPhysicalMaterial({
    color: 0xf9f8f4,
    roughness: 0.38,
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide
  });
  const leftFlange = new THREE.Mesh(sideFlangeGeom, sideFlangeMat);
  leftFlange.position.set(-bagW * 0.5 + 0.16, -1.25, 0.02);
  const rightFlange = new THREE.Mesh(sideFlangeGeom, sideFlangeMat);
  rightFlange.position.set(bagW * 0.5 - 0.16, -1.25, 0.02);
  pouchGroup.add(leftFlange, rightFlange);

  return pouchGroup;
}

function createStaplesGroup() {
  const staples = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0xc9cdd2,
    roughness: 0.28,
    metalness: 0.88
  });

  // Two clean small silver staples seated flush on the folded card bottom margin (card spans y=-1.5..+1.5)
  const frontZ = SPINE_ARC / Math.PI + PAPER_THICK * 0.5 + 0.022;
  const backZ = -(SPINE_ARC / Math.PI + PAPER_THICK * 0.5 + 0.022);

  for (const sx of [-2.25, 2.25]) {
    // Front crown bar
    const crown = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.56, 4, 8), metalMat);
    crown.rotation.z = Math.PI / 2;
    crown.position.set(sx, -1.32, frontZ);
    staples.add(crown);

    // Back crimped inward legs
    const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.020, 0.20, 4, 8), metalMat);
    legL.rotation.z = Math.PI / 2;
    legL.position.set(sx - 0.15, -1.32, backZ);
    const legR = new THREE.Mesh(new THREE.CapsuleGeometry(0.020, 0.20, 4, 8), metalMat);
    legR.rotation.z = Math.PI / 2;
    legR.position.set(sx + 0.15, -1.32, backZ);
    staples.add(legL, legR);
  }
  return staples;
}

// =============================================================================
// 5. MAIN 3D ENGINE & INTERACTIVE CONTROLLER
// =============================================================================
const canvas = document.getElementById('scene-canvas');
const loadingOverlay = document.getElementById('loading-overlay');
const webglFallback = document.getElementById('webgl-fallback');
const readoutVariant = document.getElementById('readout-variant');
const readoutState = document.getElementById('readout-state');
const gestureHint = document.getElementById('gesture-hint');
const foldSlider = document.getElementById('fold-slider');
const foldValueEl = document.getElementById('fold-value');
const flipLabel = document.getElementById('flip-label');
const toggleStaplesBtn = document.getElementById('toggle-staples');
const toggleSafezoneBtn = document.getElementById('toggle-safezone');

let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance'
  });
} catch (err) {
  loadingOverlay.classList.add('is-done');
  webglFallback.hidden = false;
  console.error('WebGL unavailable:', err);
}

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.1, 100);

const state = {
  variant: 'A',
  mode: 'pouch',       // 'pouch' | 'card' | 'crease' | 'flat'
  foldDeg: 176,        // current rendered fold angle
  targetFoldDeg: 176,  // animated target fold angle
  showPouch: true,
  showStaples: true,
  showSafeZone: false,
  side: 'front',
  pouchOpacity: 1
};

// Camera tween state (cancelled immediately if user drags/zooms manually!)
let camAnim = null;
const startCameraTween = (toPos, toTarget, durationMs = 680) => {
  camAnim = {
    startTime: performance.now(),
    duration: durationMs,
    fromPos: camera.position.clone(),
    toPos: toPos.clone(),
    fromTarget: controls.target.clone(),
    toTarget: toTarget.clone()
  };
};

let controls, cardAssembly, pouchGroup, staplesGroup, groundShadow;
const textures = {};

if (renderer) {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  // Soft warm physical studio environment reflections
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.42;

  // Natural warm daylight lighting rig
  const hemi = new THREE.HemisphereLight(0xfff9f0, 0xdccbb8, 0.92);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff7ec, 1.38);
  keyLight.position.set(-7, 11, 12);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 36;
  const s = 9.5;
  keyLight.shadow.camera.left = -s;
  keyLight.shadow.camera.right = s;
  keyLight.shadow.camera.top = s;
  keyLight.shadow.camera.bottom = -s;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xf6e8d7, 0.58);
  fillLight.position.set(9, 4, -10);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xfff4e2, 0.44);
  rimLight.position.set(0, 12, -4);
  scene.add(rimLight);

  // OrbitControls
  controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.075;
  controls.rotateSpeed = 0.78;
  controls.zoomSpeed = 0.92;
  controls.panSpeed = 0.6;
  controls.minDistance = 4.2;
  controls.maxDistance = 42;
  controls.maxPolarAngle = Math.PI * 0.94;
  controls.minPolarAngle = Math.PI * 0.06;

  controls.addEventListener('start', () => {
    camAnim = null;
    gestureHint.classList.add('is-hidden');
  });

  // Ground contact shadow plane beneath the pouch
  const shadowGeom = new THREE.PlaneGeometry(36, 36);
  const shadowMat = new THREE.ShadowMaterial({ opacity: 0.14 });
  groundShadow = new THREE.Mesh(shadowGeom, shadowMat);
  groundShadow.rotation.x = -Math.PI / 2;
  groundShadow.position.y = -5.9;
  groundShadow.receiveShadow = true;
  scene.add(groundShadow);

  // Build 3D objects
  const paperBump = makePaperBumpTexture();
  const safeZoneTex = makeSafeZoneTexture();
  const cookieBump = makeCookieBumpTexture();
  const crimpBump = makeCrimpBumpTexture();

  cardAssembly = createFoldedCardAssembly(paperBump, safeZoneTex);
  cardAssembly.setFoldAngleDeg(state.foldDeg);
  cardAssembly.group.position.set(0, POUCH_TOP_Y, 0);
  scene.add(cardAssembly.group);

  staplesGroup = createStaplesGroup();
  cardAssembly.group.add(staplesGroup);

  pouchGroup = createCookiePouchAssembly(cookieBump, crimpBump);
  scene.add(pouchGroup);

  // Set responsive initial camera framing cleanly above the bottom control dock!
  const isCompact = window.innerWidth < 680;
  const initDist = isCompact ? 31.5 : 24.8;
  camera.position.set(-2.4, 1.4, initDist);
  controls.target.set(0, isCompact ? -1.45 : -1.15, 0);
  controls.update();

  // Load all 3 crisp 2048px flat artwork textures immediately for zero-lag switching!
  const loader = new THREE.TextureLoader();
  const maxAniso = Math.min(16, renderer.capabilities.getMaxAnisotropy());
  const loadVariantTex = (code) =>
    new Promise((resolve, reject) => {
      loader.load(
        `./textures/${code}_flat.webp`,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = maxAniso;
          tex.generateMipmaps = true;
          tex.minFilter = THREE.LinearMipmapLinearFilter;
          tex.magFilter = THREE.LinearFilter;
          textures[code] = tex;
          resolve(tex);
        },
        undefined,
        reject
      );
    });

  Promise.all(['A', 'B', 'C'].map(loadVariantTex))
    .then(() => {
      cardAssembly.outerMat.map = textures[state.variant];
      cardAssembly.outerMat.needsUpdate = true;
      loadingOverlay.classList.add('is-done');
    })
    .catch((err) => {
      console.error('Texture load failed:', err);
      loadingOverlay.classList.add('is-done');
    });

  // Resize handler using clean viewport dimensions
  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });

  // Animation loop
  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);

    // Smoothly interpolate fold angle
    if (Math.abs(state.foldDeg - state.targetFoldDeg) > 0.05) {
      state.foldDeg += (state.targetFoldDeg - state.foldDeg) * Math.min(1, dt * 8.5);
      cardAssembly.setFoldAngleDeg(state.foldDeg);
      foldSlider.value = String(Math.round(state.foldDeg));
      foldValueEl.textContent = `${Math.round(state.foldDeg)}°`;
    }

    // Smoothly seat card at POUCH_TOP_Y when on pouch, or centered at y=0 when standalone/flat
    const targetCardY = state.showPouch && state.foldDeg > 162 ? POUCH_TOP_Y : 0;
    cardAssembly.group.position.y += (targetCardY - cardAssembly.group.position.y) * Math.min(1, dt * 8);

    // Show/hide pouch cleanly depending on mode & fold angle
    const pouchShouldShow = state.showPouch && state.foldDeg > 162;
    pouchGroup.visible = pouchShouldShow;
    groundShadow.position.y = pouchShouldShow ? -5.85 : -3.8;

    // Show staples only when folded tightly on pouch & toggle enabled
    staplesGroup.visible = pouchShouldShow && state.showStaples;

    // Smooth camera preset animation
    if (camAnim) {
      const elapsed = performance.now() - camAnim.startTime;
      const t = Math.min(1, elapsed / camAnim.duration);
      const ease = 1 - Math.pow(1 - t, 3); // Cubic ease-out
      camera.position.lerpVectors(camAnim.fromPos, camAnim.toPos, ease);
      controls.target.lerpVectors(camAnim.fromTarget, camAnim.toTarget, ease);
      if (t >= 1) camAnim = null;
    }

    controls.update();

    // Update live Front/Back indicator based on current camera Z relative to target
    const isBack = camera.position.z < controls.target.z - 0.15;
    const nextSide = isBack ? 'back' : 'front';
    if (nextSide !== state.side) {
      state.side = nextSide;
      flipLabel.textContent = isBack ? 'Về mặt trước' : 'Lật mặt sau';
    }

    renderer.render(scene, camera);
  }
  animate();
}

// =============================================================================
// 6. UI CONTROLS — STRICTLY PRESERVING CAMERA ON VARIANT SWITCH!
// =============================================================================
function updateReadout() {
  readoutVariant.textContent = VARIANTS[state.variant].shortLabel;
  let desc = 'Trên túi · Gập đôi 70×30 mm';
  if (state.mode === 'flat' || state.targetFoldDeg < 15) {
    desc = 'Trải phẳng 70×60 mm (Mặt sau xoay 180°)';
  } else if (state.mode === 'crease') {
    desc = `Soi nếp gập 30 mm (${Math.round(state.targetFoldDeg)}°)`;
  } else if (!state.showPouch) {
    desc = 'Chỉ thẻ · Gập đôi 70×30 mm';
  }
  readoutState.textContent = desc;
}

function setActiveModeButton(actionName) {
  document.querySelectorAll('.mode-btn[aria-pressed]').forEach((btn) => {
    const active = btn.dataset.action === actionName;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
}

// CRITICAL: Switch design A / B / C WITHOUT touching camera position, target, zoom, or fold angle!
function selectVariant(code) {
  if (!VARIANTS[code]) return;
  state.variant = code;
  if (cardAssembly && textures[code]) {
    cardAssembly.outerMat.map = textures[code];
    cardAssembly.outerMat.needsUpdate = true;
  }
  document.querySelectorAll('.variant-btn').forEach((btn) => {
    const active = btn.dataset.variant === code;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  updateReadout();
  syncDialogVariant(code);
}

document.querySelectorAll('.variant-btn').forEach((btn) => {
  btn.addEventListener('click', () => selectVariant(btn.dataset.variant));
});

// Camera & Mode actions
function applyAction(action) {
  if (!controls) return;
  gestureHint.classList.add('is-hidden');
  const isCompact = window.innerWidth < 680;
  const zSign = camera.position.z >= controls.target.z ? 1 : -1;

  if (action === 'pouch') {
    state.mode = 'pouch';
    state.showPouch = true;
    state.targetFoldDeg = 176;
    setActiveModeButton('pouch');
    startCameraTween(
      new THREE.Vector3(-2.4 * zSign, 1.4, (isCompact ? 31.5 : 24.8) * zSign),
      new THREE.Vector3(0, isCompact ? -1.45 : -1.15, 0)
    );
  } else if (action === 'card') {
    state.mode = 'card';
    state.showPouch = false;
    state.targetFoldDeg = 176;
    setActiveModeButton('card');
    startCameraTween(
      new THREE.Vector3(-1.2 * zSign, 0.7, (isCompact ? 17.5 : 12.6) * zSign),
      new THREE.Vector3(0, isCompact ? -0.65 : -0.45, 0)
    );
  } else if (action === 'flip') {
    // Smooth 180-degree flip around Y axis keeping current distance & vertical elevation!
    const offset = camera.position.clone().sub(controls.target);
    const flipped = new THREE.Vector3(-offset.x, offset.y, -offset.z).add(controls.target);
    startCameraTween(flipped, controls.target.clone(), 720);
  } else if (action === 'zoom') {
    // Macro zoom straight onto the 70 x 30 mm card face for diacritic verification
    const cardY = state.showPouch && state.targetFoldDeg > 162 ? POUCH_TOP_Y : 0;
    const zoomDist = isCompact ? 14.2 : 10.2;
    startCameraTween(
      new THREE.Vector3(0, cardY - (isCompact ? 0.42 : 0.28), zoomDist * zSign),
      new THREE.Vector3(0, cardY - (isCompact ? 0.52 : 0.38), 0),
      640
    );
  } else if (action === 'crease') {
    // Dedicated 3/4 ridge close-up angled down at the 30 mm top fold spine
    state.mode = 'crease';
    state.showPouch = false;
    state.targetFoldDeg = 148;
    setActiveModeButton('crease');
    startCameraTween(
      new THREE.Vector3(6.6, 5.2, isCompact ? 14.2 : 10.6),
      new THREE.Vector3(0, isCompact ? -0.35 : -0.25, 0),
      720
    );
  } else if (action === 'flat') {
    // Smooth animated unfold to 0 degrees -> true 70 x 60 mm flat print sheet cleanly above dock!
    state.mode = 'flat';
    state.showPouch = false;
    state.targetFoldDeg = 0;
    setActiveModeButton('flat');
    startCameraTween(
      new THREE.Vector3(0, isCompact ? -0.95 : -0.82, isCompact ? 22.8 : 16.4),
      new THREE.Vector3(0, isCompact ? -0.95 : -0.82, 0),
      780
    );
  }
  updateReadout();
}

document.querySelectorAll('.mode-btn').forEach((btn) => {
  btn.addEventListener('click', () => applyAction(btn.dataset.action));
});

document.getElementById('btn-reset-view').addEventListener('click', () => {
  if (!controls) return;
  const isCompact = window.innerWidth < 680;
  state.mode = 'pouch';
  state.showPouch = true;
  state.targetFoldDeg = 176;
  setActiveModeButton('pouch');
  startCameraTween(
    new THREE.Vector3(-2.4, 1.4, isCompact ? 31.5 : 24.8),
    new THREE.Vector3(0, isCompact ? -1.45 : -1.15, 0)
  );
  updateReadout();
});

// Live manual fold slider
foldSlider.addEventListener('input', () => {
  const deg = Number(foldSlider.value);
  state.targetFoldDeg = deg;
  foldValueEl.textContent = `${deg}°`;
  if (deg < 15) {
    state.mode = 'flat';
    setActiveModeButton('flat');
  } else if (deg < 162) {
    state.mode = 'crease';
    setActiveModeButton('crease');
  } else {
    state.mode = state.showPouch ? 'pouch' : 'card';
    setActiveModeButton(state.mode);
  }
  updateReadout();
});

// Toggle staples
toggleStaplesBtn.addEventListener('click', () => {
  state.showStaples = !state.showStaples;
  toggleStaplesBtn.classList.toggle('is-active', state.showStaples);
  toggleStaplesBtn.setAttribute('aria-pressed', String(state.showStaples));
});

// Toggle 3 mm safe zone overlay directly on the 3D card
toggleSafezoneBtn.addEventListener('click', () => {
  state.showSafeZone = !state.showSafeZone;
  toggleSafezoneBtn.classList.toggle('is-active', state.showSafeZone);
  toggleSafezoneBtn.setAttribute('aria-pressed', String(state.showSafeZone));
  if (cardAssembly) {
    cardAssembly.overlayMesh.visible = state.showSafeZone;
  }
});

// =============================================================================
// 7. ACCESSIBLE NATIVE <dialog> DETAILS + SAFARI closedby="any" FALLBACK
// =============================================================================
const infoDialog = document.getElementById('info-dialog');
const dlgFront = document.getElementById('dlg-img-front');
const dlgBack = document.getElementById('dlg-img-back');
const dlgMockup = document.getElementById('dlg-img-mockup');
const dlgSpecs = document.getElementById('dlg-specs');

function syncDialogVariant(code) {
  const v = VARIANTS[code];
  if (!v) return;
  dlgFront.src = `./textures/${code}_front.webp`;
  dlgBack.src = `./textures/${code}_back.webp`;
  dlgMockup.src = `./textures/${code}_mockup.webp`;
  dlgSpecs.innerHTML = `
    <div><dt>Nguồn mỹ thuật Việt</dt><dd>${v.source}</dd></div>
    <div><dt>Bố cục mặt trước</dt><dd>${v.layout}</dd></div>
    <div><dt>Câu chuyện mặt sau</dt><dd>${v.backStory}</dd></div>
    <div><dt>Kiểu chữ &amp; độ rõ dấu</dt><dd>${v.typography}</dd></div>
  `;
  document.querySelectorAll('.d-tab').forEach((t) => {
    t.classList.toggle('is-active', t.dataset.dvariant === code);
  });
}

syncDialogVariant('A');

document.querySelectorAll('.d-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    selectVariant(tab.dataset.dvariant);
  });
});

document.getElementById('btn-open-info').addEventListener('click', () => {
  syncDialogVariant(state.variant);
  infoDialog.showModal();
});

const fbOpen = document.getElementById('fallback-open-info');
if (fbOpen) {
  fbOpen.addEventListener('click', () => {
    syncDialogVariant(state.variant);
    infoDialog.showModal();
  });
}

// Progressive fallback for closedby="any" in Safari (Modern Web Guidance pattern)
if (!('closedBy' in HTMLDialogElement.prototype)) {
  const isOutside = (e, dlg) => {
    const r = dlg.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  let pressedOutside = false;
  infoDialog.addEventListener('pointerdown', (e) => {
    pressedOutside = isOutside(e, infoDialog);
  });
  infoDialog.addEventListener('pointerup', (e) => {
    if (pressedOutside && isOutside(e, infoDialog)) infoDialog.close();
  });
}

// Auto-hide gesture hint gently after 6 seconds
setTimeout(() => gestureHint.classList.add('is-hidden'), 6000);
