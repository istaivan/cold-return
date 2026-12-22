// Cold Return • live/fleet/styles.js (v0.55)
// The body plan dresses every hull and shapes every starbase, so a hive's fleet looks grown, a raptor's looks feathered.
// dressShip(THREE, grp, v, mats, track): fins (aquatic), horns (land animals), segments (insectoids), wings (avians),
//   sacs (floaters), crystals (living stone), machine (no dressing beyond the v0.53 ring).
// buildStyledStarbase(THREE, style, side, disposables): coral, burrow, hive, aerie, bloom, lattice, machine, orbital.
// Unit scale: a starbase spans about 2 units; callers scale it.
const TAU = Math.PI * 2;

export function dressShip(THREE, grp, v, mats, track) {
  const { hullMat, trimMat, glowMat, darkMat } = mats;
  const e = v.elongation || 1.1;
  const d = v.dress;
  if (d === 'fins') {
    const dorsal = track(new THREE.ConeGeometry(0.16, 0.62, 3), trimMat);
    dorsal.scale.set(0.25, 1, 1.4); dorsal.position.set(-0.1, 0.36, 0); dorsal.rotation.z = -0.5; grp.add(dorsal);
    for (const s of [-1, 1]) {
      const pec = track(new THREE.ConeGeometry(0.14, 0.7, 3), hullMat);
      pec.scale.set(1, 1, 0.18); pec.rotation.set(s * 1.25, 0, -1.9); pec.position.set(-0.05, -0.08, s * 0.44); grp.add(pec);
    }
    for (let k = 0; k < 3; k++) {
      const rib = track(new THREE.TorusGeometry(0.3 - k * 0.04, 0.025, 5, 14), trimMat);
      rib.rotation.y = Math.PI / 2; rib.position.x = 0.4 - k * 0.32; grp.add(rib);
    }
    const tail = track(new THREE.ConeGeometry(0.22, 0.4, 3), glowMat);
    tail.scale.set(0.2, 1, 1); tail.rotation.z = Math.PI / 2; tail.position.set(-1.0 * e, 0, 0); grp.add(tail);
  } else if (d === 'horns') {
    for (const s of [-1, 1]) {
      const horn = track(new THREE.TorusGeometry(0.34, 0.05, 6, 14, Math.PI * 0.75), trimMat);
      horn.position.set(0.78 * e, 0.06, s * 0.2); horn.rotation.set(Math.PI / 2, 0, s > 0 ? Math.PI * 0.15 : Math.PI * 0.6); grp.add(horn);
      const tusk = track(new THREE.ConeGeometry(0.05, 0.42, 6), glowMat);
      tusk.rotation.z = -Math.PI / 2; tusk.position.set(1.02 * e, -0.14, s * 0.16); grp.add(tusk);
    }
    for (let k = 0; k < 4; k++) {
      const plate = track(new THREE.BoxGeometry(0.26, 0.08, 0.52), darkMat);
      plate.position.set(0.5 - k * 0.32, 0.27, 0); plate.rotation.z = 0.12; grp.add(plate);
    }
    const ram = track(new THREE.SphereGeometry(0.2, 8, 6), darkMat);
    ram.scale.set(0.6, 0.9, 1.2); ram.position.set(0.86 * e, 0, 0); grp.add(ram);
  } else if (d === 'segments') {
    for (let k = 0; k < 4; k++) {
      const seg = track(new THREE.SphereGeometry(0.22 - k * 0.025, 10, 8), k % 2 ? hullMat : trimMat);
      seg.scale.set(1.15, 0.8, 1); seg.position.set(0.5 - k * 0.38, 0.05, 0); grp.add(seg);
    }
    for (const s of [-1, 1]) {
      const mand = track(new THREE.ConeGeometry(0.05, 0.42, 4), glowMat);
      mand.rotation.set(0, s * 0.45, -Math.PI / 2); mand.position.set(0.95 * e, 0, s * 0.12); grp.add(mand);
      for (let k = 0; k < 3; k++) {
        const legM = track(new THREE.CylinderGeometry(0.018, 0.012, 0.5, 4), darkMat);
        legM.position.set(0.3 - k * 0.3, -0.18, s * 0.28); legM.rotation.set(s * 0.9, 0, 0.3); grp.add(legM);
      }
      const ant = track(new THREE.CylinderGeometry(0.008, 0.004, 0.6, 3), trimMat);
      ant.position.set(0.8 * e, 0.28, s * 0.12); ant.rotation.set(s * 0.4, 0, -0.9); grp.add(ant);
    }
  } else if (d === 'wings') {
    for (const s of [-1, 1]) {
      const wing = track(new THREE.BoxGeometry(0.7, 0.03, 1.1), hullMat);
      wing.position.set(-0.2, 0.06, s * 0.66); wing.rotation.set(s * -0.12, s * 0.5, 0); grp.add(wing);
      for (let k = 0; k < 4; k++) {
        const fe = track(new THREE.BoxGeometry(0.32, 0.02, 0.09), k % 2 ? trimMat : glowMat);
        fe.position.set(-0.52 - k * 0.04, 0.05, s * (0.62 + k * 0.17)); fe.rotation.y = s * (0.5 + k * 0.08); grp.add(fe);
      }
      const talon = track(new THREE.ConeGeometry(0.035, 0.26, 4), darkMat);
      talon.position.set(0.1, -0.22, s * 0.16); talon.rotation.z = 2.6; grp.add(talon);
    }
    const beak = track(new THREE.ConeGeometry(0.12, 0.42, 4), trimMat);
    beak.rotation.z = -Math.PI / 2; beak.position.set(1.02 * e, 0.02, 0); grp.add(beak);
    for (let k = -1; k <= 1; k++) {
      const tf = track(new THREE.BoxGeometry(0.36, 0.02, 0.1), trimMat);
      tf.position.set(-0.98 * e, 0.02, k * 0.1); tf.rotation.y = k * 0.35; grp.add(tf);
    }
  } else if (d === 'sacs') {
    const sacMat = new THREE.MeshStandardMaterial({ color: mats.glowMat.color, emissive: mats.glowMat.color, emissiveIntensity: 0.35, transparent: true, opacity: 0.45, roughness: 0.3 });
    mats.disposables?.push(sacMat);
    for (let k = 0; k < 3; k++) {
      const sac = track(new THREE.SphereGeometry(0.26 - k * 0.04, 12, 10), sacMat);
      sac.scale.set(1.3, 0.9, 1); sac.position.set(0.3 - k * 0.4, 0.38 + (k % 2) * 0.06, 0); grp.add(sac);
    }
    for (let k = 0; k < 5; k++) {
      const fil = track(new THREE.CylinderGeometry(0.008, 0.003, 0.8, 3), glowMat);
      fil.position.set(-0.2 + k * 0.12, -0.44, (k - 2) * 0.09); fil.rotation.z = 0.15; grp.add(fil);
    }
  } else if (d === 'crystals') {
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * TAU;
      const cr = track(new THREE.ConeGeometry(0.07, 0.42 + (k % 3) * 0.12, 5), k % 2 ? trimMat : glowMat);
      cr.position.set(0.3 - (k % 3) * 0.35, Math.cos(a) * 0.22, Math.sin(a) * 0.22); cr.rotation.set(a, 0, 0); grp.add(cr);
    }
    const geo = track(new THREE.OctahedronGeometry(0.22, 0), glowMat);
    geo.position.set(0.1, 0.32, 0); grp.add(geo);
  }
}

export function buildStyledStarbase(THREE, style, side, disposables = []) {
  const grp = new THREE.Group();
  const hex = side === 0 ? 0x5df4ff : 0xff9848;
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x2c4054, roughness: 0.42, metalness: 0.6 });
  const trimMat = new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.55, roughness: 0.3, metalness: 0.4 });
  const glowMat = new THREE.MeshBasicMaterial({ color: hex });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x5a4a40, roughness: 0.8, metalness: 0.05 });
  const glassMat = new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.25, transparent: true, opacity: 0.42, roughness: 0.2 });
  disposables.push(hullMat, trimMat, glowMat, skinMat, glassMat);
  const mk = (g, m) => { disposables.push(g); return new THREE.Mesh(g, m); };
  if (style === 'coral') {
    // a spiral shell station: a growing chambered tube with coral spurs
    const pts = [];
    for (let k = 0; k <= 40; k++) { const t = k / 40, a = t * TAU * 1.6; pts.push(new THREE.Vector3(Math.cos(a) * (0.2 + t * 0.8), (t - 0.5) * 0.6, Math.sin(a) * (0.2 + t * 0.8))); }
    const curve = new THREE.CatmullRomCurve3(pts);
    grp.add(mk(new THREE.TubeGeometry(curve, 80, 0.16, 10, false), hullMat));
    for (let k = 0; k < 9; k++) { const p = curve.getPoint(0.15 + k * 0.09); const c = mk(new THREE.ConeGeometry(0.05, 0.4, 5), trimMat); c.position.copy(p); c.position.y += 0.22; c.rotation.z = (k % 3 - 1) * 0.5; grp.add(c); }
    grp.add(mk(new THREE.SphereGeometry(0.22, 12, 10), glowMat));
  } else if (style === 'burrow') {
    // a walled bastion: crenellated ring wall, horned ramparts, a burrow mouth in a central mound
    grp.add(mk(new THREE.CylinderGeometry(1.0, 1.08, 0.42, 8, 1, true), skinMat));
    for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; const m = mk(new THREE.BoxGeometry(0.22, 0.2, 0.16), hullMat); m.position.set(Math.cos(a) * 1.02, 0.3, Math.sin(a) * 1.02); m.rotation.y = -a; grp.add(m);
      const horn = mk(new THREE.ConeGeometry(0.06, 0.46, 6), trimMat); horn.position.set(Math.cos(a) * 1.12, 0.5, Math.sin(a) * 1.12); horn.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); grp.add(horn) }
    const mound = mk(new THREE.SphereGeometry(0.6, 14, 10, 0, TAU, 0, Math.PI / 2), skinMat); grp.add(mound);
    const mouth = mk(new THREE.TorusGeometry(0.2, 0.06, 6, 14), glowMat); mouth.position.set(0, 0.32, 0.46); mouth.rotation.x = -0.6; grp.add(mouth);
  } else if (style === 'hive') {
    // a honeycomb: hexagonal cells around a brood core
    const cell = new THREE.CylinderGeometry(0.2, 0.2, 0.5, 6); disposables.push(cell);
    for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) { if (Math.abs(q + r) > 2) continue; const x = (q + r / 2) * 0.36, z = r * 0.31; const m = new THREE.Mesh(cell, (q + r) % 2 ? hullMat : skinMat); m.position.set(x, Math.sin(q * 1.7 + r) * 0.12, z); m.scale.y = 0.7 + ((q * 7 + r * 3) & 3) * 0.2; grp.add(m) }
    const core = mk(new THREE.SphereGeometry(0.3, 12, 10), glowMat); core.position.y = 0.4; core.scale.set(1, 1.4, 1); grp.add(core);
  } else if (style === 'aerie') {
    // a tall aerie spire with perch rings and wing vanes
    grp.add(mk(new THREE.CylinderGeometry(0.06, 0.2, 2.2, 8), hullMat));
    for (let k = 0; k < 3; k++) { const ring = mk(new THREE.TorusGeometry(0.4 + k * 0.18, 0.03, 6, 22), trimMat); ring.rotation.x = Math.PI / 2; ring.position.y = 0.7 - k * 0.6; grp.add(ring) }
    for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU; const vane = mk(new THREE.BoxGeometry(0.9, 0.02, 0.18), k % 2 ? trimMat : hullMat); vane.position.set(Math.cos(a) * 0.5, 0.2 + (k % 2) * 0.3, Math.sin(a) * 0.5); vane.rotation.set(0, -a, 0.35); grp.add(vane) }
    const crown = mk(new THREE.ConeGeometry(0.16, 0.5, 6), glowMat); crown.position.y = 1.3; grp.add(crown);
  } else if (style === 'bloom') {
    // a cluster of drifting gas-sac domes
    for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU; const r = k ? 0.6 : 0; const s = mk(new THREE.SphereGeometry(k ? 0.32 : 0.46, 14, 12), glassMat); s.position.set(Math.cos(a) * r, (k % 3) * 0.14, Math.sin(a) * r); grp.add(s);
      const stalk = mk(new THREE.CylinderGeometry(0.015, 0.01, 0.9, 4), glowMat); stalk.position.set(Math.cos(a) * r, -0.5, Math.sin(a) * r); grp.add(stalk) }
  } else if (style === 'lattice') {
    // a growing crystal lattice: nodes on a cube grid joined by thin struts
    const node = new THREE.OctahedronGeometry(0.16, 0), strut = new THREE.CylinderGeometry(0.02, 0.02, 0.6, 4); disposables.push(node, strut);
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
      if ((x + y + z) % 2) continue
      const n = new THREE.Mesh(node, (x + z) % 2 ? glowMat : trimMat); n.position.set(x * 0.6, y * 0.6, z * 0.6); n.scale.setScalar(1 + (y + 1) * 0.15); grp.add(n)
      if (x < 1) { const s = new THREE.Mesh(strut, hullMat); s.rotation.z = Math.PI / 2; s.position.set(x * 0.6 + 0.3, y * 0.6, z * 0.6); grp.add(s) }
      if (y < 1) { const s = new THREE.Mesh(strut, hullMat); s.position.set(x * 0.6, y * 0.6 + 0.3, z * 0.6); grp.add(s) }
    }
  } else if (style === 'machine') {
    const cube = new THREE.BoxGeometry(0.34, 0.34, 0.34); disposables.push(cube);
    for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) { const m = new THREE.Mesh(cube, (x + z) % 2 ? hullMat : trimMat); m.position.set(x * 0.42, Math.abs(x * z) * 0.2, z * 0.42); grp.add(m) }
    const ring = mk(new THREE.TorusGeometry(0.9, 0.04, 6, 4), glowMat); ring.rotation.x = Math.PI / 2; grp.add(ring);
  } else {
    // the v0.54 orbital hub
    grp.add(mk(new THREE.OctahedronGeometry(0.5, 0), hullMat));
    const ring = mk(new THREE.TorusGeometry(0.9, 0.09, 6, 18), hullMat); ring.rotation.x = Math.PI / 2; grp.add(ring);
    const halo = mk(new THREE.TorusGeometry(1.0, 0.04, 5, 18), glowMat); halo.rotation.x = Math.PI / 2; grp.add(halo);
    grp.add(mk(new THREE.CylinderGeometry(0.06, 0.12, 1.1, 6), glowMat));
  }
  grp.userData.style = style;
  return grp;
}
export const STYLES = ['coral', 'burrow', 'hive', 'aerie', 'bloom', 'lattice', 'machine', 'orbital'];
