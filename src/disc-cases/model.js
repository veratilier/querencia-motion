import * as T from 'three';
import { surface, lidArt } from './textures.js';
import { makeRack } from './shelf.js';

// 正交场景。浏览器禁用 WebGL 时，用相同的姿态和纹理绘制 CSS 3D 版本。
export function makeModel(host) {
  const canvas = document.createElement('canvas');
  const options = { alpha: true, antialias: true, powerPreference: 'low-power' };
  const context = canvas.getContext('webgl2', options);
  if (!context) return cssCases(host);
  const renderer = new T.WebGLRenderer({ ...options, canvas, context });
  renderer.setClearColor(0, 0);
  host.append(canvas);
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-180, 180, 150, -150, 1, 1100);
  camera.position.z = 421;
  scene.add(new T.AmbientLight(0xffffff, 1.25));
  for (const [x, y, z, intensity] of [
    [-145, 180, 140, 2.3],
    [170, 35, 80, 1.45],
    [15, -150, 50, 0.9],
  ]) {
    const light = new T.DirectionalLight(0xffffff, intensity);
    light.position.set(x, y, z);
    scene.add(light);
  }
  const ray = new T.Raycaster(),
    targets = [],
    models = new Map();
  const chromeBase = new T.MeshPhongMaterial({ color: 0x94959b, specular: 0xffffff, shininess: 32 });
  const steelBase = new T.MeshPhongMaterial({ color: 0x414147, specular: 0xdedee5, shininess: 25 });
  const inkBase = new T.MeshPhongMaterial({ color: 0x141519, specular: 0x66676a, shininess: 58 });
  function texture(el) {
    const tex = new T.CanvasTexture(el);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return tex;
  }
  const glassBase = new T.MeshBasicMaterial({
    map: texture(lidArt()),
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
  });
  function mesh(parent, geometry, material, x, y, z) {
    const m = new T.Mesh(geometry, material);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  const rack = makeRack(chromeBase, inkBase, steelBase);
  scene.add(rack);
  function fade(root, alpha) {
    root.visible = alpha > 0;
    if (!root.visible || root.userData.alpha === alpha) return;
    root.userData.alpha = alpha;
    root.traverse((part) => {
      if (!part.material) return;
      part.material.transparent = alpha < 1 || !part.material.depthWrite;
      part.material.opacity = alpha;
    });
  }
  function build(i, tray, print) {
    const chrome = chromeBase.clone(),
      steel = steelBase.clone(),
      ink = inkBase.clone(),
      glass = glassBase.clone();
    const root = new T.Group(),
      hinge = new T.Group();
    scene.add(root);
    const slab = (parent, mat, x, y, z, w, h, d) =>
      mesh(parent, new T.BoxGeometry(w, h, d), mat, x, y, z);
    const base = slab(root, chrome, 0, 0, -4.2, 149, 131, 7);
    slab(root, ink, 0, 0, -3.4, 147, 129, 6.5);
    const front = new T.MeshBasicMaterial({ map: texture(tray) });
    mesh(root, new T.PlaneGeometry(149, 131), front, 0, 0, 0.1);
    // 盘托、盘面、金属外圈与中心卡扣
    mesh(root, new T.CylinderGeometry(60, 60, 1.65, 100), chrome, 7, 0, 1.45).rotation.x = Math.PI / 2;
    const label = new T.MeshBasicMaterial({ map: texture(print) });
    const disc = mesh(root, new T.CircleGeometry(59.6, 120), label, 7, 0, 2.35);
    mesh(root, new T.TorusGeometry(59.7, 0.38, 8, 112), chrome, 7, 0, 2.22);
    mesh(root, new T.CylinderGeometry(7.2, 7.2, 1.6, 48), ink, 7, 0, 3.19).rotation.x = Math.PI / 2;
    for (let k = 0; k < 14; k++) {
      const a = (k * Math.PI) / 7;
      slab(root, steel, 7 + 5.3 * Math.sin(a), 5.3 * Math.cos(a), 4.1, 0.9, 3.3, 0.8).rotation.z = -a;
    }
    for (const x of [-73, -59, 73]) slab(root, chrome, x, 0, 0.45, 1.1, 128, 4.3);
    // 左侧铰链原点，盒盖可独立转动。
    root.add(hinge);
    hinge.position.set(-59, 0, 5);
    const lid = mesh(hinge, new T.PlaneGeometry(132, 131), glass, 66, 0, 0);
    for (const sign of [-1, 1]) {
      slab(hinge, chrome, 66, 64.8 * sign, -1.65, 131, 1.2, 5);
      slab(hinge, chrome, 66 + 65.5 * sign, 0, -0.55, 1.15, 130, 2.7);
      mesh(hinge, new T.CylinderGeometry(2.4, 2.4, 9, 20), chrome, 0, 59 * sign, -1);
      for (const x of [37, 95]) slab(hinge, chrome, x, 62.8 * sign, -1, 14, 1.6, 2);
    }
    for (const t of [base, disc, lid]) {
      t.userData.index = i;
      targets.push(t);
    }
    models.set(i, { root, hinge, label, front, chrome, steel, ink, glass });
  }
  function remove(i) {
    const { root, label, front, chrome, steel, ink, glass } = models.get(i);
    for (const m of [chrome, steel, ink, glass]) m.dispose();
    for (let k = targets.length - 1; k >= 0; k--)
      if (targets[k].userData.index === i) targets.splice(k, 1);
    root.traverse((obj) => obj.geometry?.dispose());
    for (const m of [label, front]) {
      m.map.dispose();
      m.dispose();
    }
    scene.remove(root);
    models.delete(i);
  }
  function draw(poses, away) {
    rack.position.set(0, -63 - 8 * away, -28 - 26 * away);
    fade(rack, 1 - away);
    for (const [i, p] of poses) {
      const { root, hinge } = models.get(i);
      fade(root, p.hidden ? 0 : (p.opacity ?? 1));
      root.position.set(p.x, p.y, p.z);
      root.rotation.set(p.rx, p.ry, p.rz, 'ZYX');
      root.scale.setScalar(p.scale);
      hinge.rotation.y = p.hinge;
    }
    renderer.render(scene, camera);
  }
  function pick(x, y) {
    ray.setFromCamera({ x: x * 2 - 1, y: 1 - y * 2 }, camera);
    return ray
      .intersectObjects(targets, false)
      .find((h) => models.get(h.object.userData.index).root.visible)?.object.userData.index;
  }
  function resize() {
    const size = Math.min(1800, Math.ceil(host.clientWidth * Math.min(devicePixelRatio || 1, 3)));
    renderer.setSize(size, Math.round((size * 5) / 6), false);
  }
  function replace(i, print) {
    const mat = models.get(i).label;
    mat.map.image = print;
    mat.map.needsUpdate = true;
  }
  return { build, remove, draw, pick, resize, replace };
}

function cssCases(host) {
  const stage = document.createElement('div');
  stage.className = 'fallback';
  host.append(stage);
  const rack = document.createElement('div');
  rack.className = 'rack';
  stage.append(rack);
  const models = new Map(),
    lidURL = 'url(' + lidArt().toDataURL() + ')';
  function build(i, tray, print) {
    const box = document.createElement('div');
    box.className = 'box';
    box.dataset.index = i;
    box.innerHTML = '<div class="face"></div><div class="lid"></div>';
    const [face, lid] = box.children;
    lid.style.backgroundImage = lidURL;
    stage.append(box);
    models.set(i, { box, tray, face, lid });
    replace(i, print);
  }
  function replace(i, print) {
    const { tray, face } = models.get(i);
    const composite = surface(149, 131, (g) => {
      g.drawImage(tray, -74.5, -65.5, 149, 131);
      g.translate(7, 0);
      g.beginPath();
      g.arc(0, 0, 60, 0, Math.PI * 2);
      g.clip();
      g.drawImage(print, -60, -60, 120, 120);
    });
    face.style.backgroundImage = 'url(' + composite.toDataURL() + ')';
  }
  function draw(poses, away) {
    rack.style.opacity = 1 - away;
    rack.style.transform = 'translateY(' + away * 40 + '%)';
    for (const [i, p] of poses) {
      const { box, lid } = models.get(i);
      box.hidden = !!p.hidden;
      box.style.opacity = p.opacity ?? 1;
      box.style.zIndex = String(Math.round(p.z + 500));
      box.style.transform =
        'translate(' +
        (p.x / 149) * 100 +
        '%,' +
        (-p.y / 131) * 100 +
        '%) rotateZ(' +
        -p.rz +
        'rad) rotateY(' +
        p.ry +
        'rad) rotateX(' +
        -p.rx +
        'rad) scale(' +
        p.scale +
        ')';
      lid.style.transform = 'rotateY(' + p.hinge + 'rad)';
    }
  }
  function pick(x, y) {
    const r = host.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + x * r.width, r.top + y * r.height)?.closest('.box');
    if (hit && stage.contains(hit)) return hit.dataset.index;
  }
  stage.style.pointerEvents = 'auto';
  return {
    build,
    remove(i) {
      models.get(i).box.remove();
      models.delete(i);
    },
    replace,
    draw,
    pick,
    resize() {},
  };
}
