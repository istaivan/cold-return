// Cold Return • live/council/view.js
// Three.js r178 3D War Council Parade & Launch Cinematic.
// Features:
//  - Species-accurate 3D leader (reusing live/fauna/geometry.js)
//  - Species-accurate 3D alien rally ranks standing & marching (ice/ocean/volcanic/cloud/machine/cyborg)
//  - Soviet May Day-inspired military parade customized to Technological Serendipity & Tech tier:
//      * stone (<0.15): tracked cryogenic comet-tug crawlers hauling tethered ice
//      * atomic (0.15..0.39): 8-wheel mobile nuclear TEL rocket launcher trucks
//      * ion (0.40..0.64): 3000 AD armored mobile ion-railgun & orbital PD laser rigs
//      * torch/warp (>=0.65): suspensor-lifted hovering heavy war-floats & ceremonial arks gliding above a
//        bustling processional grand ground-road, plus overhead V-formation 3D starfleet flyovers!
//  - Three signal-fan sweeps at spec.fanBeats ([.16, .42, .68]) answered in unison by the alien host!
//  - 3D Crew Control Deck, 3D Comet Intercept/Physics burn, and 3D Launch departure shots.

import * as THREE from '../space/vendor/three.module.min.js';
import { buildCreatureMesh } from '../fauna/geometry.js';
import { buildModularShip3D } from '../fleet/battle3d.js';

const TAU = Math.PI * 2;

function rngFor(seed) {
  let x = ((seed | 0) ^ 0x9e3779b9) >>> 0;
  return () => {
    x = (Math.imul(1664525, x) + 1013904223) >>> 0;
    return x / 4294967296;
  };
}

/**
 * Converts our live/fauna/geometry.js creature mesh directly into a Three.js BufferGeometry Mesh.
 */
export function buildThreeSpeciesLeader(spec, disposables) {
  const asset = buildCreatureMesh({
    seed: spec.seed + (spec.side || 0) * 131 + ((spec.tech || 0) * 17),
    kind: spec.kind || 'ice',
    clade: spec.clade || null,                       // v0.55: body plan and its archetype, the same creature as the Species card
    archetype: Number.isInteger(spec.archetype) ? spec.archetype : undefined,
    mutations: spec.mutations || 0,
    phage: spec.phage || 0,
    leader: true,
    enemy: !!spec.side,
    machine: !!spec.machine,
    cyborg: !!spec.cyborg,
  });
  const m = asset.mesh;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(m.positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(m.normals, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(m.colors, 3));
  geo.setIndex(new THREE.BufferAttribute(m.indices, 1));
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.34,
    metalness: spec.machine ? 0.8 : spec.cyborg ? 0.55 : 0.18,
    emissive: new THREE.Color(spec.phage > 0 ? '#24c878' : spec.side ? '#ff5533' : '#1898b8'),
    emissiveIntensity: spec.phage > 0 ? 0.36 : 0.25,
    side: THREE.DoubleSide,
  });
  disposables.push(geo, mat);
  return new THREE.Mesh(geo, mat);
}

/**
 * Builds a compact species-accurate 3D alien citizen/soldier silhouette for the massed parade ranks.
 * Zero human sticks — every rank clearly displays its species body plan!
 */
export function buildSpeciesRankGeometry(kind, machine, cyborg, disposables, clade = null) {
  const parts = [];
  const add = (g) => { disposables.push(g); parts.push(g); return g; };
  // v0.55 (claude): the ranks march in their body plan
  if (!machine && clade === 'terrestrial') {
    const body = add(new THREE.BoxGeometry(0.26, 0.24, 0.5)); body.translate(0, 0.42, 0);
    const head = add(new THREE.SphereGeometry(0.12, 8, 6)); head.translate(0, 0.56, 0.3);
    for (const [x, z] of [[-0.1, 0.18], [0.1, 0.18], [-0.1, -0.18], [0.1, -0.18]]) { const l = add(new THREE.CylinderGeometry(0.035, 0.03, 0.32, 5)); l.translate(x, 0.16, z); }
    return { parts, hoverY: 0.0 };
  }
  if (!machine && clade === 'insectoid') {
    for (const [z, r] of [[0.26, 0.09], [0.06, 0.11], [-0.22, 0.15]]) { const g = add(new THREE.SphereGeometry(r, 8, 6)); g.scale(1, 0.85, 1.25); g.translate(0, 0.34, z); }
    for (const z of [0.12, 0.02, -0.08]) for (const x of [-1, 1]) { const l = add(new THREE.CylinderGeometry(0.012, 0.01, 0.4, 3)); l.rotateZ(x * 0.9); l.translate(x * 0.17, 0.2, z); }
    const ant = add(new THREE.CylinderGeometry(0.008, 0.006, 0.3, 3)); ant.rotateX(-0.8); ant.translate(0, 0.5, 0.38);
    return { parts, hoverY: 0.0 };
  }
  if (!machine && clade === 'avian') {
    const body = add(new THREE.ConeGeometry(0.15, 0.56, 6)); body.translate(0, 0.42, 0);
    const head = add(new THREE.SphereGeometry(0.09, 8, 6)); head.translate(0, 0.76, 0.04);
    const beak = add(new THREE.ConeGeometry(0.03, 0.14, 4)); beak.rotateX(Math.PI / 2); beak.translate(0, 0.75, 0.15);
    for (const x of [-1, 1]) { const w = add(new THREE.BoxGeometry(0.42, 0.03, 0.18)); w.rotateZ(x * 0.5); w.translate(x * 0.2, 0.52, -0.02); }
    return { parts, hoverY: 0.04 };
  }
  if (!machine && clade === 'lithic') {
    const a = add(new THREE.OctahedronGeometry(0.2, 0)); a.scale(1, 1.6, 1); a.translate(0, 0.38, 0);
    const b = add(new THREE.OctahedronGeometry(0.1, 0)); b.scale(1, 1.8, 1); b.translate(0.14, 0.58, 0.02);
    return { parts, hoverY: 0.0 };
  }
  if (!machine && clade === 'floater') kind = 'cloud';
  if (!machine && clade === 'aquatic') kind = 'ocean';
  if (machine) {
    // Articulated geometric hexagonal walker-drone
    const body = add(new THREE.CylinderGeometry(0.18, 0.14, 0.52, 6));
    body.translate(0, 0.42, 0);
    const head = add(new THREE.OctahedronGeometry(0.14, 0));
    head.translate(0, 0.78, 0);
    return { parts, hoverY: 0.08 };
  }
  if (kind === 'ocean') {
    // Hovering scalloped medusa bell with hanging tentacle cluster
    const bell = add(new THREE.SphereGeometry(0.24, 10, 8, 0, TAU, 0, Math.PI * 0.6));
    bell.translate(0, 0.62, 0);
    const skirt = add(new THREE.ConeGeometry(0.14, 0.48, 6));
    skirt.rotateX(Math.PI);
    skirt.translate(0, 0.36, 0);
    return { parts, hoverY: 0.24 };
  }
  if (kind === 'volcanic') {
    // Broad armored basalt carapace walker with dorsal vent cone
    const shell = add(new THREE.DodecahedronGeometry(0.24, 0));
    shell.scale(1.18, 0.68, 1.35);
    shell.translate(0, 0.28, 0);
    const vent = add(new THREE.CylinderGeometry(0.06, 0.11, 0.28, 6));
    vent.translate(0, 0.52, -0.05);
    return { parts, hoverY: 0.0 };
  }
  if (kind === 'cloud') {
    // Buoyant inflated gas-sac + sweeping wing-sail
    const sac = add(new THREE.SphereGeometry(0.20, 10, 8));
    sac.scale(1.0, 1.25, 1.15);
    sac.translate(0, 0.72, 0);
    const wing = add(new THREE.BoxGeometry(0.68, 0.04, 0.22));
    wing.translate(0, 0.64, 0);
    return { parts, hoverY: 0.32 };
  }
  // 'ice': crystalline spire-nautilus gliding on frost tendrils
  const spire = add(new THREE.ConeGeometry(0.22, 0.62, 6));
  spire.translate(0, 0.62, 0);
  const core = add(new THREE.OctahedronGeometry(0.14, 0));
  core.translate(0, 0.26, 0);
  return { parts, hoverY: 0.14 };
}

/**
 * Builds an original tech-era parade vehicle (rolling down the boulevard amidst the species ranks):
 *   tier 0 (stone):  Heavy tracked cryo-tug crawler hauling a frosted ice boulder
 *   tier 1 (atomic): 8-wheel Soviet May Day-inspired TEL mobile nuclear rocket launcher
 *   tier 2 (ion):    3000 AD armored mobile ion-railgun & orbital laser carrier
 *   tier 3 (torch/warp): Suspensor-lifted hovering armored war-float & gilded processional ark!
 */
function buildParadeVehicle(tier, colorHex, disposables) {
  const grp = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x263547, roughness: 0.55, metalness: 0.58 });
  const trimMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(colorHex), emissive: new THREE.Color(colorHex), emissiveIntensity: 0.35, roughness: 0.35, metalness: 0.5 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x101822, roughness: 0.8, metalness: 0.3 });
  const glowMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(colorHex) });
  disposables.push(hullMat, trimMat, darkMat, glowMat);
  const mk = (g, m) => { disposables.push(g); return new THREE.Mesh(g, m); };

  if (tier === 0) {
    // Heavy tracked cryogenic comet-tug crawler carrying a tethered frosted boulder
    const bed = mk(new THREE.BoxGeometry(1.5, 0.36, 3.2), hullMat);
    bed.position.y = 0.44;
    grp.add(bed);
    for (const s of [-1, 1]) {
      const tread = mk(new THREE.BoxGeometry(0.32, 0.42, 3.3), darkMat);
      tread.position.set(s * 0.78, 0.22, 0);
      grp.add(tread);
    }
    const rock = mk(new THREE.DodecahedronGeometry(0.72, 0), trimMat);
    rock.position.set(0, 1.15, -0.2);
    grp.add(rock);
    const ring = mk(new THREE.TorusGeometry(0.84, 0.06, 6, 16), glowMat);
    ring.position.set(0, 1.15, -0.2);
    ring.rotation.x = Math.PI / 2;
    grp.add(ring);
  } else if (tier === 1) {
    // 8-wheel mobile nuclear TEL rocket launcher truck (May Day parade spirit)
    const chassis = mk(new THREE.BoxGeometry(1.45, 0.48, 3.8), hullMat);
    chassis.position.y = 0.56;
    grp.add(chassis);
    const cab = mk(new THREE.BoxGeometry(1.38, 0.55, 0.95), darkMat);
    cab.position.set(0, 1.02, 1.32);
    grp.add(cab);
    for (let w = 0; w < 4; w++) {
      for (const s of [-1, 1]) {
        const wheel = mk(new THREE.CylinderGeometry(0.28, 0.28, 0.24, 12), darkMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(s * 0.78, 0.28, -1.35 + w * 0.9);
        grp.add(wheel);
      }
    }
    // Elevated canted nuclear missile tube & nose cone
    const tube = mk(new THREE.CylinderGeometry(0.32, 0.36, 3.3, 14), trimMat);
    tube.rotation.x = Math.PI * 0.36;
    tube.position.set(0, 1.45, -0.35);
    grp.add(tube);
    const cone = mk(new THREE.ConeGeometry(0.32, 0.78, 14), glowMat);
    cone.rotation.x = Math.PI * 0.36;
    cone.position.set(0, 2.24, 0.56);
    grp.add(cone);
  } else if (tier === 2) {
    // 3000 AD armored mobile ion-railgun & orbital PD laser battery rig
    const body = mk(new THREE.BoxGeometry(1.55, 0.46, 3.5), hullMat);
    body.position.y = 0.54;
    grp.add(body);
    for (let w = 0; w < 3; w++) {
      for (const s of [-1, 1]) {
        const pod = mk(new THREE.BoxGeometry(0.3, 0.34, 0.85), darkMat);
        pod.position.set(s * 0.84, 0.22, -1.1 + w * 1.1);
        grp.add(pod);
      }
    }
    const turret = mk(new THREE.CylinderGeometry(0.54, 0.64, 0.42, 8), darkMat);
    turret.position.set(0, 0.96, -0.1);
    grp.add(turret);
    for (const s of [-0.18, 0.18]) {
      const rail = mk(new THREE.BoxGeometry(0.1, 0.12, 2.8), trimMat);
      rail.position.set(s, 1.38, 0.55);
      rail.rotation.x = -0.26;
      grp.add(rail);
    }
    const cap = mk(new THREE.TorusGeometry(0.42, 0.05, 6, 16), glowMat);
    cap.position.set(0, 1.15, -0.1);
    cap.rotation.x = Math.PI / 2;
    grp.add(cap);
  } else {
    // High-serendipity suspensor-lifted hovering war-ark & gilded processional float!
    const barge = mk(new THREE.CylinderGeometry(1.15, 0.78, 0.55, 8), hullMat);
    barge.scale.set(1.0, 1.0, 1.75);
    barge.position.y = 1.25;
    grp.add(barge);
    const prow = mk(new THREE.ConeGeometry(0.75, 1.4, 6), trimMat);
    prow.rotation.x = Math.PI / 2;
    prow.position.set(0, 1.28, 2.05);
    grp.add(prow);
    // Glowing suspensor lift rings hovering clearly above the ground-road
    for (const z of [-1.1, 0, 1.1]) {
      const ring = mk(new THREE.TorusGeometry(0.68, 0.055, 6, 18), glowMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(0, 0.78, z);
      grp.add(ring);
    }
    // Tall processional war-standard / warp-torpedo crest atop the suspensor ark
    const mast = mk(new THREE.CylinderGeometry(0.06, 0.08, 1.85, 8), trimMat);
    mast.position.set(0, 2.25, -0.2);
    grp.add(mast);
    const orb = mk(new THREE.OctahedronGeometry(0.36, 0), glowMat);
    orb.position.set(0, 3.18, -0.2);
    grp.add(orb);
  }
  return grp;
}

/**
 * Mounts the 3D War Council cinematic inside `container` (1280×720).
 * Contract: returns { render(tSeconds), dispose(), selfCheck() }.
 */
export function mount(container, spec = {}) {
  const doc = container.ownerDocument || document;
  const canvas = doc.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:1280px;height:720px;z-index:1;display:block;pointer-events:none';
  container.insertBefore(canvas, container.firstChild);

  let renderer = null;
  let webglOk = false;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: false, antialias: true });
    renderer.setPixelRatio(1);
    renderer.setSize(1280, 720, false);
    renderer.setClearColor(0x050d1a, 1);
    webglOk = true;
  } catch (_) {
    renderer = null;
    webglOk = false;
  }

  const disposables = [];
  const seed = (spec.seed | 0) || 171;
  const rng = rngFor(seed ^ ((spec.side || 0) * 997));
  const colorHex = spec.side ? '#ff8b54' : '#68f2ff';
  const enemyHex = spec.side ? '#68f2ff' : '#ff8b54';
  const seren = Number.isFinite(spec.serendipity) ? spec.serendipity : 0.45;
  const tech = Number.isFinite(spec.tech) ? spec.tech : 2;
  // Combine Serendipity ceiling AND live Tech progress within serendipity (0..4) for rich parade progression!
  const serenTier = seren < 0.15 ? 0 : seren < 0.40 ? 1 : seren < 0.65 ? 2 : seren < 0.85 ? 3 : 4;
  const techTier = tech <= 1 ? 0 : tech === 2 ? 1 : tech <= 4 ? 2 : tech <= 6 ? 3 : 4;
  const paradeTier = Math.min(4, Math.max(Math.min(serenTier, techTier), serenTier >= 3 && tech >= 3 ? 3 : techTier));
  const stars = Array.isArray(spec.stars) && spec.stars.length ? spec.stars : [{ type: 'Yellow star', m: 1, color: '#ffe09d' }];
  const starCol = new THREE.Color(stars[0].color || '#ffe09d');
  const biomeKind = spec.machine ? 'machine' : (spec.kind || 'ice');
  const fanBeats = Array.isArray(spec.fanBeats) && spec.fanBeats.length ? spec.fanBeats : [0.16, 0.42, 0.68];
  const shots = Array.isArray(spec.shots) ? spec.shots : [];
  const archStyle = Math.floor(rng() * 4); // 0 obelisk colonnade, 1 brutalist slabs, 2 arched viaduct, 3 ringed spires

  const camera = new THREE.PerspectiveCamera(45, 1280 / 720, 0.2, 260);

  // ── 1. LEADER SHOT SCENE ───────────────────────────────────────────────────────────────────
  const leaderScene = new THREE.Scene();
  leaderScene.background = new THREE.Color(0x05101e);
  leaderScene.add(new THREE.HemisphereLight(0x88c4ff, 0x101c30, 0.9));
  const lKey = new THREE.DirectionalLight(0xfff4df, 2.2);
  lKey.position.set(-4, 6, 7);
  leaderScene.add(lKey);
  const lRim = new THREE.DirectionalLight(new THREE.Color(colorHex), 1.6);
  lRim.position.set(5, 2, -6);
  leaderScene.add(lRim);

  const leaderMesh = buildThreeSpeciesLeader(spec, disposables);
  leaderMesh.scale.setScalar(1.62);   // v0.55: headroom for tall body plans (herons, saurians, regalia)
  leaderScene.add(leaderMesh);

  // Monumental glowing banners behind leader
  for (const x of [-4.2, 4.2]) {
    const bGeo = new THREE.PlaneGeometry(1.4, 5.2);
    const bMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(colorHex), transparent: true, opacity: 0.24, side: THREE.DoubleSide });
    disposables.push(bGeo, bMat);
    const ban = new THREE.Mesh(bGeo, bMat);
    ban.position.set(x, 0.2, -3.5);
    leaderScene.add(ban);
  }

  // ── 2. PARADE (HOST) SCENE — Variegated by Planet/Biome, Star Type(s), Serendipity & Tech Level! ──
  const hostScene = new THREE.Scene();
  const skyTint = new THREE.Color(
    biomeKind === 'volcanic' ? 0x1e0e0b
      : biomeKind === 'ocean' ? 0x081a2c
        : biomeKind === 'cloud' ? 0x162238
          : biomeKind === 'machine' ? 0x0b111c
            : biomeKind === 'desert' ? 0x2a1a0c : biomeKind === 'jungle' ? 0x0b1c12 : biomeKind === 'crystal' ? 0x140c24
            : 0x081628
  ).lerp(starCol, 0.16);
  hostScene.background = skyTint;
  hostScene.fog = new THREE.FogExp2(skyTint.getHex(), biomeKind === 'cloud' ? 0.019 : 0.014);
  hostScene.add(new THREE.HemisphereLight(starCol.clone().lerp(new THREE.Color(0xffffff), 0.35), 0x162232, 1.15));
  const hSun = new THREE.DirectionalLight(starCol, 2.25);
  hSun.position.set(-14, 22, 12);
  hostScene.add(hSun);
  const hAccent = new THREE.PointLight(new THREE.Color(colorHex), 3.2, 48);
  hAccent.position.set(8, 7, 4);
  hostScene.add(hAccent);

  // Render actual 1..5 suns in the parade sky matching the star system's real star types & colors!
  for (let si = 0; si < Math.min(5, stars.length); si++) {
    const st = stars[si];
    const sr = 1.8 + Math.min(2.6, (st.m || 1) * 0.9);
    const sGeo = new THREE.SphereGeometry(sr, 18, 14);
    const sMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(st.color || '#ffe09d') });
    disposables.push(sGeo, sMat);
    const sunOrb = new THREE.Mesh(sGeo, sMat);
    sunOrb.position.set(16 - si * 7.5, 19 + (si % 2) * 3.5, -56 - si * 4);
    hostScene.add(sunOrb);
  }

  // Biome-customized planetary ground / sea / lava / cloud-deck terrain beneath the grand parade road!
  const groundColor = biomeKind === 'volcanic' ? 0x261210
    : biomeKind === 'ocean' ? 0x0a2e4c
      : biomeKind === 'cloud' ? 0x24344e
        : biomeKind === 'machine' ? 0x121822
          : biomeKind === 'desert' ? 0x6a4a26 : biomeKind === 'jungle' ? 0x1d3a1e : biomeKind === 'crystal' ? 0x2e2448
          : (paradeTier >= 3 ? 0x1d3444 : 0x15283a);
  const roadMat = new THREE.MeshStandardMaterial({
    color: groundColor,
    roughness: biomeKind === 'ocean' || biomeKind === 'ice' ? 0.32 : 0.82,
    metalness: biomeKind === 'machine' ? 0.72 : biomeKind === 'ocean' ? 0.35 : 0.12,
    emissive: biomeKind === 'volcanic' ? new THREE.Color(0x6e1c08) : new THREE.Color(0x000000),
    emissiveIntensity: biomeKind === 'volcanic' ? 0.45 : 0,
  });
  const groundGeo = new THREE.PlaneGeometry(120, 120);
  groundGeo.rotateX(-Math.PI / 2);
  disposables.push(roadMat, groundGeo);
  hostScene.add(new THREE.Mesh(groundGeo, roadMat));

  // Biome landmark vistas flanking the avenue: glacier peaks (ice), lava rivers (volcanic), storm-banks (cloud), sea piers (ocean)
  if (biomeKind === 'ice' || biomeKind === 'volcanic') {
    const peakMat = new THREE.MeshStandardMaterial({
      color: biomeKind === 'ice' ? 0x5288ac : 0x2b2226,
      roughness: biomeKind === 'ice' ? 0.35 : 0.85,
      emissive: biomeKind === 'volcanic' ? new THREE.Color(0xff4c18) : new THREE.Color(0x103850),
      emissiveIntensity: biomeKind === 'volcanic' ? 0.32 : 0.18,
    });
    disposables.push(peakMat);
    for (let i = 0; i < 10; i++) {
      const side = i % 2 ? 1 : -1;
      const pkGeo = new THREE.ConeGeometry(4.5 + (i % 3) * 2.2, 10 + (i % 4) * 3.5, 5);
      disposables.push(pkGeo);
      const pk = new THREE.Mesh(pkGeo, peakMat);
      pk.position.set(side * (22 + (i % 3) * 6), 4.5, -48 + i * 9);
      hostScene.add(pk);
    }
  } else if (biomeKind === 'desert' || biomeKind === 'jungle' || biomeKind === 'crystal') {
    // v0.55 worlds: dune ridges and mesas, the jungle canopy, singing crystal spires
    const mat = new THREE.MeshStandardMaterial({
      color: biomeKind === 'desert' ? 0x9a6c3a : biomeKind === 'jungle' ? 0x24502a : 0x6a52a8,
      roughness: biomeKind === 'crystal' ? 0.25 : 0.9, metalness: biomeKind === 'crystal' ? 0.3 : 0,
      emissive: biomeKind === 'crystal' ? new THREE.Color(0x6a40c8) : biomeKind === 'jungle' ? new THREE.Color(0x0a3010) : new THREE.Color(0),
      emissiveIntensity: biomeKind === 'crystal' ? 0.35 : 0.2,
    });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3a2a1c, roughness: 0.9 });
    disposables.push(mat, trunkMat);
    for (let i = 0; i < 16; i++) {
      const side = i % 2 ? 1 : -1, x = side * (17 + (i % 4) * 5), z = -50 + i * 6.5;
      let g;
      if (biomeKind === 'desert') { g = i % 3 ? new THREE.SphereGeometry(6 + (i % 3) * 2, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2) : new THREE.CylinderGeometry(4, 5.5, 7 + (i % 4), 6); }
      else if (biomeKind === 'jungle') { g = new THREE.ConeGeometry(3 + (i % 3), 9 + (i % 4) * 2, 7); const tg = new THREE.CylinderGeometry(0.4, 0.6, 4, 5); disposables.push(tg); const tr = new THREE.Mesh(tg, trunkMat); tr.position.set(x, 2, z); hostScene.add(tr); }
      else { g = new THREE.ConeGeometry(1.2 + (i % 3) * 0.6, 8 + (i % 5) * 3, 5); }
      disposables.push(g);
      const m = new THREE.Mesh(g, mat);
      m.position.set(x, biomeKind === 'jungle' ? 7 : biomeKind === 'crystal' ? 4 + (i % 5) * 1.5 : 0, z);
      if (biomeKind === 'desert') m.scale.set(1.8, 0.5, 1.2);
      if (biomeKind === 'crystal') m.rotation.z = (i % 3 - 1) * 0.25;
      hostScene.add(m);
    }
  } else if (biomeKind === 'cloud') {
    const puffMat = new THREE.MeshStandardMaterial({ color: 0x587096, roughness: 0.9, transparent: true, opacity: 0.72 });
    disposables.push(puffMat);
    for (let i = 0; i < 12; i++) {
      const side = i % 2 ? 1 : -1;
      const cGeo = new THREE.SphereGeometry(5.5 + (i % 3) * 2, 12, 8);
      disposables.push(cGeo);
      const puff = new THREE.Mesh(cGeo, puffMat);
      puff.scale.set(1.6, 0.5, 1.4);
      puff.position.set(side * (18 + (i % 3) * 5), -1.2 + (i % 2) * 1.4, -46 + i * 8);
      hostScene.add(puff);
    }
  }

  // Central boulevard strip with ceremonial border strips (elevated causeway on ocean/cloud/volcanic worlds!)
  const aveGeo = new THREE.BoxGeometry(7.6, 0.32, 114);
  const aveMat = new THREE.MeshStandardMaterial({
    color: paradeTier >= 3 ? 0x1c2b3a : 0x0d1826,
    roughness: 0.68,
    metalness: biomeKind === 'machine' ? 0.7 : 0.25,
  });
  disposables.push(aveGeo, aveMat);
  const ave = new THREE.Mesh(aveGeo, aveMat);
  ave.position.y = 0.08;
  hostScene.add(ave);

  const lineMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(colorHex), transparent: true, opacity: 0.55 });
  disposables.push(lineMat);
  for (const sx of [-3.6, 3.6]) {
    const lg = new THREE.PlaneGeometry(0.14, 110);
    lg.rotateX(-Math.PI / 2);
    disposables.push(lg);
    const l = new THREE.Mesh(lg, lineMat);
    l.position.set(sx, 0.05, 0);
    hostScene.add(l);
  }

  // Looming target planet in the parade sky
  const skyGeo = new THREE.SphereGeometry(5.5, 22, 16);
  const skyMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(enemyHex), transparent: true, opacity: 0.72 });
  disposables.push(skyGeo, skyMat);
  const skyPlanet = new THREE.Mesh(skyGeo, skyMat);
  skyPlanet.position.set(-14, 15, -52);
  hostScene.add(skyPlanet);

  // Session-varied monumental avenue architecture
  const archMat = new THREE.MeshStandardMaterial({ color: 0x1a2c40, roughness: 0.7, metalness: 0.25 });
  disposables.push(archMat);
  for (let i = 0; i < 6; i++) {
    const z = -42 + i * 13;
    for (const side of [-1, 1]) {
      const h = archStyle === 0 ? 7.5 : archStyle === 1 ? 5.2 : 6.4;
      const colGeo = archStyle === 0
        ? new THREE.CylinderGeometry(0.28, 0.55, h, 4)
        : new THREE.BoxGeometry(1.2, h, 0.85);
      disposables.push(colGeo);
      const col = new THREE.Mesh(colGeo, archMat);
      col.position.set(side * 12.5, h * 0.5, z);
      hostScene.add(col);
    }
  }

  // Massed species-accurate alien rally ranks flanking BOTH sides of the parade avenue!
  const rankSpec = buildSpeciesRankGeometry(spec.kind, spec.machine, spec.cyborg, disposables, spec.clade || null);
  const rankMat = new THREE.MeshStandardMaterial({
    color: spec.phage > 0 ? 0x35b874 : spec.machine ? 0x627084 : spec.kind === 'volcanic' ? 0x4c3534 : spec.kind === 'ocean' ? 0x265c84 : spec.kind === 'cloud' ? 0x4b6288 : 0x3f789c,
    roughness: 0.45,
    metalness: spec.machine ? 0.78 : 0.2,
    emissive: new THREE.Color(spec.phage > 0 ? '#a836ff' : colorHex),
    emissiveIntensity: spec.phage > 0 ? 0.32 : 0.14,
  });
  const phageCapGeo = spec.phage > 0 ? new THREE.SphereGeometry(0.11, 6, 5) : null;
  const phageCapMat = spec.phage > 0 ? new THREE.MeshBasicMaterial({ color: 0x3eff9e }) : null;
  if (phageCapGeo) disposables.push(phageCapGeo, phageCapMat);
  const staffGeo = new THREE.CylinderGeometry(0.025, 0.025, 1.9, 5);
  const flagGeo = new THREE.PlaneGeometry(0.58, 0.36);
  const flagMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(colorHex), side: THREE.DoubleSide });
  disposables.push(rankMat, staffGeo, flagGeo, flagMat);

  const rankGroups = [];
  const flagGroups = [];
  for (const flank of [-1, 1]) {
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        const g = new THREE.Group();
        for (const partGeo of rankSpec.parts) {
          g.add(new THREE.Mesh(partGeo, rankMat));
        }
        // If struck by Bloom bio-phage comet, massed alien citizens visibly sprout glowing spore-bulbs!
        if (phageCapGeo) {
          const cap = new THREE.Mesh(phageCapGeo, phageCapMat);
          cap.position.set(0.08, 0.92, 0);
          g.add(cap);
        }
        const x = flank * (5.1 + col * 1.35);
        const z = -22 + row * 4.4 + (col % 2) * 0.8;
        g.position.set(x, rankSpec.hoverY, z);
        g.rotation.y = flank > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
        hostScene.add(g);
        rankGroups.push({ g, baseY: rankSpec.hoverY, phase: row * 0.9 + col * 0.6 + flank });

        if ((row + col) % 2 === 0) {
          const fg = new THREE.Group();
          const st = new THREE.Mesh(staffGeo, rankMat);
          st.position.y = 0.95;
          fg.add(st);
          const fl = new THREE.Mesh(flagGeo, flagMat);
          fl.position.set(0.3, 1.65, 0);
          fg.add(fl);
          fg.position.set(x - flank * 0.35, 0.1, z);
          hostScene.add(fg);
          flagGroups.push({ fg, baseY: 0.1, phase: row + col });
        }
      }
    }
  }

  // Tech-era parade convoy rolling down the center avenue amidst the species ranks!
  const convoy = [];
  const vehicleCount = 4;
  for (let i = 0; i < vehicleCount; i++) {
    const v = buildParadeVehicle(paradeTier, colorHex, disposables);
    v.position.set(0, 0, -28 + i * 14);
    hostScene.add(v);
    convoy.push({ v, baseZ: -28 + i * 14, idx: i });
  }

  // High-serendipity / tech ceremonial starfleet flyover using actual 3D procedural modular ships!
  const flyover = [];
  if (paradeTier >= 2) {
    const fleetClasses = spec.fleet?.classes || [];
    for (let i = 0; i < 5; i++) {
      let m;
      if (fleetClasses.length) {
        m = buildModularShip3D(fleetClasses[i % fleetClasses.length], disposables);
        m.rotation.y = -Math.PI * 0.5;
        m.scale.multiplyScalar(1.35);
      } else {
        const fGeo = new THREE.ConeGeometry(0.32, 1.4, 4);
        fGeo.rotateX(Math.PI / 2);
        fGeo.scale(1.6, 0.35, 1.0);
        disposables.push(fGeo);
        m = new THREE.Mesh(fGeo, flagMat);
      }
      const off = i - 2;
      m.position.set(off * 3.0, 8.6 + Math.abs(off) * 0.45, -36 - Math.abs(off) * 2.5);
      hostScene.add(m);
      flyover.push({ m, off });
    }
  }

  // Elevated reviewing stand + species-accurate leader raising & sweeping the signal fan 3 times!
  const standGeo = new THREE.BoxGeometry(4.8, 2.2, 6.2);
  disposables.push(standGeo);
  const stand = new THREE.Mesh(standGeo, archMat);
  stand.position.set(7.6, 1.1, 6.5);
  hostScene.add(stand);

  const standLeader = buildThreeSpeciesLeader(spec, disposables);
  standLeader.scale.setScalar(0.95);
  standLeader.position.set(6.8, 3.2, 6.5);
  standLeader.rotation.y = -Math.PI * 0.5;
  hostScene.add(standLeader);

  // Gleaming ribbed signal fan / standard emblem held by the leader on the stand
  const fanPivot = new THREE.Group();
  fanPivot.position.set(6.2, 3.35, 6.5);
  const fanGeo = new THREE.CircleGeometry(1.15, 12, -0.8, 1.6);
  const fanMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(colorHex), side: THREE.DoubleSide });
  disposables.push(fanGeo, fanMat);
  const fanBlade = new THREE.Mesh(fanGeo, fanMat);
  fanBlade.position.set(0, 0.9, 0);
  fanPivot.add(fanBlade);
  hostScene.add(fanPivot);

  // ── 3. CREW CONTROL DECK SCENE ─────────────────────────────────────────────────────────────
  const crewScene = new THREE.Scene();
  crewScene.background = new THREE.Color(0x040b14);
  crewScene.add(new THREE.HemisphereLight(0x7ac8ff, 0x0a1420, 0.9));
  const cLight = new THREE.PointLight(new THREE.Color(colorHex), 4.0, 26);
  cLight.position.set(0, 4, 2);
  crewScene.add(cLight);

  // Curved holographic command ring + pulsing tactical console banks
  const holoGeo = new THREE.TorusGeometry(2.6, 0.06, 8, 40);
  const holoMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(colorHex), wireframe: false });
  disposables.push(holoGeo, holoMat);
  const holoRing = new THREE.Mesh(holoGeo, holoMat);
  holoRing.position.set(0, 1.8, -4.5);
  crewScene.add(holoRing);

  const holoOrbGeo = new THREE.IcosahedronGeometry(1.3, 1);
  const holoOrbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(colorHex), wireframe: true, transparent: true, opacity: 0.65 });
  disposables.push(holoOrbGeo, holoOrbMat);
  const holoOrb = new THREE.Mesh(holoOrbGeo, holoOrbMat);
  holoOrb.position.set(0, 1.8, -4.5);
  crewScene.add(holoOrb);

  for (let row = 0; row < 2; row++) {
    for (let k = -2; k <= 2; k++) {
      const deskGeo = new THREE.BoxGeometry(1.7, 0.85, 0.8);
      disposables.push(deskGeo);
      const desk = new THREE.Mesh(deskGeo, archMat);
      desk.position.set(k * 2.15, -1.2 - row * 0.55, -1.8 + row * 2.3);
      crewScene.add(desk);
      const scrGeo = new THREE.PlaneGeometry(1.3, 0.48);
      disposables.push(scrGeo);
      const scr = new THREE.Mesh(scrGeo, flagMat);
      scr.position.set(k * 2.15, -0.58 - row * 0.55, -2.05 + row * 2.3);
      scr.rotation.x = -0.35;
      crewScene.add(scr);
    }
  }

  // ── 4. PHYSICS / COMET INTERCEPT BURN & LAUNCH SCENE ───────────────────────────────────────
  const physScene = new THREE.Scene();
  physScene.background = new THREE.Color(0x030914);
  physScene.add(new THREE.HemisphereLight(0x90ccff, 0x102034, 0.85));
  const pLight = new THREE.DirectionalLight(0xfff2dc, 2.4);
  pLight.position.set(8, 6, 8);
  physScene.add(pLight);

  const nucGeo = new THREE.DodecahedronGeometry(1.45, 1);
  const nucMat = new THREE.MeshStandardMaterial({ color: 0x7692aa, roughness: 0.86, metalness: 0.1 });
  disposables.push(nucGeo, nucMat);
  const nucleus = new THREE.Mesh(nucGeo, nucMat);
  physScene.add(nucleus);

  // Glowing outgassing coma & dual ion/dust tail cones
  const comaGeo = new THREE.SphereGeometry(2.4, 18, 14);
  const comaMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(colorHex), transparent: true, opacity: 0.22 });
  disposables.push(comaGeo, comaMat);
  const coma = new THREE.Mesh(comaGeo, comaMat);
  physScene.add(coma);

  const ionGeo = new THREE.ConeGeometry(1.2, 12.0, 14, 1, true);
  ionGeo.rotateZ(Math.PI * 0.5);
  const ionMat = new THREE.MeshBasicMaterial({ color: 0x62e8ff, transparent: true, opacity: 0.34, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
  disposables.push(ionGeo, ionMat);
  const ionTail = new THREE.Mesh(ionGeo, ionMat);
  ionTail.position.set(-6.5, 0, 0);
  physScene.add(ionTail);

  const dustGeo = new THREE.ConeGeometry(1.9, 9.5, 14, 1, true);
  dustGeo.rotateZ(Math.PI * 0.44);
  const dustMat = new THREE.MeshBasicMaterial({ color: 0xffd594, transparent: true, opacity: 0.24, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
  disposables.push(dustGeo, dustMat);
  const dustTail = new THREE.Mesh(dustGeo, dustMat);
  dustTail.position.set(-5.2, -1.0, 0.4);
  physScene.add(dustTail);

  // Converging tug/vectoring ships & laser/gravity beams firing on the comet nucleus!
  const tugShips = [];
  const tugGeo = new THREE.ConeGeometry(0.28, 1.1, 4);
  tugGeo.rotateX(Math.PI / 2);
  disposables.push(tugGeo);
  for (let i = 0; i < 4; i++) {
    const a = -0.9 + i * 0.6;
    const ship = new THREE.Mesh(tugGeo, flagMat);
    ship.position.set(Math.cos(a) * 4.5, Math.sin(a) * 3.2, 2.2);
    ship.lookAt(0, 0, 0);
    physScene.add(ship);
    const bg = new THREE.BufferGeometry().setFromPoints([ship.position.clone(), new THREE.Vector3(0, 0, 0)]);
    const bm = new THREE.LineBasicMaterial({ color: new THREE.Color(colorHex), transparent: true, opacity: 0.8 });
    disposables.push(bg, bm);
    const beam = new THREE.Line(bg, bm);
    physScene.add(beam);
    tugShips.push({ ship, beam });
  }

  let disposed = false;

  function activeShot(t) {
    const b = shots.find((x) => t >= x.t0 - 0.2 && t < x.t1 + 0.45) || shots[shots.length - 1] || { shot: 'host', t0: 0, t1: 5 };
    const p = Math.min(1, Math.max(0, (t - b.t0) / Math.max(0.1, b.t1 - b.t0)));
    return { shot: b.shot, p };
  }

  function render(t = 0, pulse = 0) {
    // pulse 0..1 (v0.55): the predictive prosody's stress on the word being spoken; the camera leans in on it
    if (disposed || !renderer) return;
    const { shot, p } = activeShot(t);

    if (shot === 'leader') {
      camera.position.set(Math.sin(t * 0.45) * 0.8, 0.25 + pulse * 0.08, 5.2 - p * 0.65 - pulse * 0.55);
      camera.lookAt(0, 0.05, 0);
      leaderMesh.rotation.y = Math.sin(t * 0.7) * 0.42;
      leaderMesh.position.y = Math.sin(t * 1.8) * 0.08;
      renderer.render(leaderScene, camera);
    } else if (shot === 'host') {
      // Sweeping May Day parade camera moving across the alien host, rolling vehicles, and reviewing stand!
      // v0.55: pulled wider and turned toward the stand so the leader, the stand and the fan stay inside the title-safe margin
      camera.position.set(-4.8 + p * 6.4 - pulse * 0.4, 5.2 - p * 0.6, 18.4 - p * 3.2 - pulse * 1.2);
      camera.lookAt(2.6, 2.0, -2.8);

      // Signal fan three-sweep salute at fanBeats ([.16, .42, .68])
      const sweepPower = Math.max(...fanBeats.map((a) => Math.max(0, 1 - Math.abs(p - a) / 0.085)));
      const answer = fanBeats.some((a) => p > a + 0.03 && p < a + 0.16);
      fanPivot.rotation.z = -0.35 + sweepPower * 1.55 + pulse * 0.25;
      fanPivot.rotation.x = Math.sin(t * 7) * 0.12 * sweepPower;
      standLeader.rotation.y = -Math.PI * 0.5 + Math.sin(t * 2.1) * 0.12;

      for (const rk of rankGroups) {
        const bounce = Math.abs(Math.sin(t * 4.8 + rk.phase)) * (answer ? 0.34 : 0.09);
        rk.g.position.y = rk.baseY + bounce;
      }
      for (const fl of flagGroups) {
        fl.fg.position.y = fl.baseY + (answer ? 0.65 : 0.06 * Math.sin(t * 4 + fl.phase));
      }
      for (const c of convoy) {
        const z = ((c.baseZ + t * (paradeTier >= 3 ? 5.2 : 3.4) + 34) % 58) - 34;
        c.v.position.z = z;
        c.v.position.y = paradeTier >= 3 ? Math.sin(t * 2.6 + c.idx) * 0.16 : 0;
      }
      for (const fl of flyover) {
        fl.m.position.z = ((t * 18 + fl.off * 4 + 40) % 72) - 42;
      }
      renderer.render(hostScene, camera);
    } else if (shot === 'crew') {
      camera.position.set(Math.sin(t * 0.4) * 1.2, 1.3, 6.2);
      camera.lookAt(0, 0.4, -3.0);
      holoRing.rotation.z = t * 0.85;
      holoOrb.rotation.y = t * 0.9;
      holoOrb.rotation.x = t * 0.45;
      renderer.render(crewScene, camera);
    } else if (shot === 'physics') {
      camera.position.set(Math.cos(t * 0.35) * 9.5, 2.8, Math.sin(t * 0.35) * 9.5);
      camera.lookAt(0, 0, 0);
      nucleus.rotation.y = t * 0.6;
      nucleus.rotation.x = t * 0.35;
      coma.scale.setScalar(1.0 + Math.sin(t * 3.5) * 0.08);
      for (const ts of tugShips) ts.beam.visible = true;
      renderer.render(physScene, camera);
    } else {
      // 'launch' dramatic comet departure surging across the frame!
      camera.position.set(-2.5 + p * 4.5, 1.6 - p * 0.8, 9.5 - p * 3.2);
      camera.lookAt(p * 3.5, 0, 0);
      nucleus.position.set(-3.0 + p * 8.5, 0, 0);
      coma.position.copy(nucleus.position);
      ionTail.position.set(nucleus.position.x - 6.5, 0, 0);
      dustTail.position.set(nucleus.position.x - 5.2, -0.9, 0.4);
      for (const ts of tugShips) ts.beam.visible = false;
      renderer.render(physScene, camera);
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const d of disposables) {
      if (d && typeof d.dispose === 'function') d.dispose();
    }
    if (renderer) { renderer.dispose(); renderer = null; }
    if (canvas.parentNode === container) container.removeChild(canvas);
  }

  function selfCheck() {
    return !disposed && webglOk && convoy.length === 4 && rankGroups.length > 40;
  }

  return { render, dispose, selfCheck };
}
