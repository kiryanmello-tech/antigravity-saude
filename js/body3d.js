// ============================================================================
// ANTIGRAVITY | REAL-TIME 3D WEBGL HUMAN BODY SCANNER (Three.js + GLTFLoader)
// Modelo humano real esculpido (Xbot.glb) · Órbita 360° · Raycasting · Zoom 3D
// ============================================================================

window.AG_BODY3D = (function () {
  // Malhas 3D humanas anatômicas reais (.glb) com fallback automático
  // Futuro: basta colocar "assets/kiryan.glb" em primeiro lugar quando gerarmos o 3D da sua foto!
  const MODEL_URLS = [
    "https://cdn.jsdelivr.net/gh/bhagyeshsave/human-3d-body@main/client/public/geometries/human_body.glb",
    "https://cdn.jsdelivr.net/gh/bhagyeshsave/human-3d-body@master/client/public/geometries/human_body.glb",
    "https://cdn.jsdelivr.net/gh/vchhikara/Soma-Tracker-prototype@main/public/models/human_body.glb",
    "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r147/examples/models/gltf/Xbot.glb"
  ];

  let renderer = null;
  let scene = null;
  let camera = null;
  let rafId = null;
  let clock = null;
  let mixer = null;
  let containerEl = null;
  let modelRoot = null;
  let focusBeacon = null;
  let trunkLight = null;
  let onSelectCallback = null;
  let activeSeg = "overview";

  // Câmera esférica com interpolação suave a 60fps
  const camCurrent = { theta: 0.14, phi: 1.48, radius: 3.65, tx: 0, ty: 0.04, tz: 0 };
  const camTarget = { theta: 0.14, phi: 1.48, radius: 3.65, tx: 0, ty: 0.04, tz: 0 };

  const CAMERA_PRESETS = {
    overview: { theta: 0.14,  phi: 1.48, radius: 3.65, tx: 0,     ty: 0.04,  tz: 0,    beacon: null,                         label: "3D · ARRASTE 360°" },
    armR:     { theta: 1.38,  phi: 1.42, radius: 1.45, tx: 0.24,  ty: 0.28,  tz: 0.02, beacon: { x: 0.27,  y: 0.28, z: 0.02, color: 0xc6f36b, r: 0.15 }, label: "BRAÇO DIREITO · 3D" },
    armL:     { theta: -1.38, phi: 1.42, radius: 1.45, tx: -0.24, ty: 0.28,  tz: 0.02, beacon: { x: -0.27, y: 0.28, z: 0.02, color: 0xc6f36b, r: 0.15 }, label: "BRAÇO ESQUERDO · 3D" },
    trunk:    { theta: 0.34,  phi: 1.45, radius: 1.55, tx: 0,     ty: 0.16,  tz: 0.04, beacon: { x: 0,     y: 0.14, z: 0.04, color: 0xff7a59, r: 0.24 }, label: "TRONCO · ALVO 3D" },
    legR:     { theta: 0.85,  phi: 1.54, radius: 1.72, tx: 0.12,  ty: -0.46, tz: 0,    beacon: { x: 0.13,  y: -0.44, z: 0.02, color: 0xc6f36b, r: 0.18 }, label: "PERNA DIREITA · 3D" },
    legL:     { theta: -0.85, phi: 1.54, radius: 1.72, tx: -0.12, ty: -0.46, tz: 0,    beacon: { x: -0.13, y: -0.44, z: 0.02, color: 0xc6f36b, r: 0.18 }, label: "PERNA ESQUERDA · 3D" }
  };

  let isDragging = false;
  let pointerMoved = false;
  let lastX = 0;
  let lastY = 0;
  let raycaster = null;
  let pointerNDC = null;

  function setupLighting(sc) {
    const THREE = window.THREE;

    // Luz ambiente fria de estúdio escuro
    const hemi = new THREE.HemisphereLight(0xb8d4cc, 0x0b0f14, 0.58);
    sc.add(hemi);

    // Key light frontal-superior suave (titânio escuro)
    const key = new THREE.DirectionalLight(0xe2e8f0, 1.05);
    key.position.set(1.8, 3.0, 3.2);
    sc.add(key);

    // Fill light sutil
    const fill = new THREE.DirectionalLight(0xc6f36b, 0.45);
    fill.position.set(-2.0, 1.2, 2.5);
    sc.add(fill);

    // Rim light esquerda (Sage Mint biométrico)
    const rimL = new THREE.DirectionalLight(0xc6f36b, 1.65);
    rimL.position.set(-2.6, 1.6, -2.0);
    sc.add(rimL);

    // Rim light direita (titânio frio)
    const rimR = new THREE.DirectionalLight(0x94a3b8, 1.15);
    rimR.position.set(2.6, 1.0, -1.8);
    sc.add(rimR);

    // Luz térmica coral concentrada na região abdominal (Alvo Primário: Tronco)
    trunkLight = new THREE.PointLight(0xff7a59, 3.4, 1.05, 1.6);
    trunkLight.position.set(0, 0.14, 0.42);
    sc.add(trunkLight);
  }

  function buildPlatform(sc) {
    const THREE = window.THREE;
    const g = new THREE.Group();
    g.position.y = -1.04;

    const r1 = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.432, 64),
      new THREE.MeshBasicMaterial({ color: 0xc6f36b, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
    );
    r1.rotation.x = -Math.PI / 2;
    g.add(r1);

    const r2 = new THREE.Mesh(
      new THREE.RingGeometry(0.64, 0.648, 64),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, side: THREE.DoubleSide })
    );
    r2.rotation.x = -Math.PI / 2;
    g.add(r2);

    const tickGeo = new THREE.PlaneGeometry(0.01, 0.08);
    const tickMat = new THREE.MeshBasicMaterial({ color: 0xc6f36b, transparent: true, opacity: 0.35, side: THREE.DoubleSide });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const tick = new THREE.Mesh(tickGeo, tickMat);
      tick.rotation.x = -Math.PI / 2;
      tick.rotation.z = -a;
      tick.position.set(Math.sin(a) * 0.54, 0.001, Math.cos(a) * 0.54);
      g.add(tick);
    }

    sc.add(g);
  }

  function createFocusBeacon(sc) {
    const THREE = window.THREE;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.006, 16, 48),
      new THREE.MeshBasicMaterial({ color: 0xc6f36b, transparent: true, opacity: 0.85 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.visible = false;
    sc.add(ring);
    return ring;
  }

  // Classifica qual região anatômica foi clicada com base nas coordenadas 3D (x, y)
  function classifyPointToSegment(pt) {
    if (!pt) return null;
    // Pernas (abaixo do quadril)
    if (pt.y < -0.02) {
      return pt.x >= 0 ? "legR" : "legL";
    }
    // Braços (laterais acima do quadril)
    if (pt.y >= -0.02 && pt.y <= 0.62 && Math.abs(pt.x) > 0.19) {
      return pt.x > 0 ? "armR" : "armL";
    }
    // Tronco
    if (pt.y >= -0.02 && pt.y <= 0.62) {
      return "trunk";
    }
    return "overview";
  }

  function loadRealHumanModel(container) {
    const THREE = window.THREE;
    if (!THREE.GLTFLoader) return;

    // Indicador discreto de carregamento
    const loaderBadge = document.createElement("div");
    loaderBadge.id = "body3dLoaderBadge";
    loaderBadge.style.cssText =
      "position:absolute; inset:0; display:flex; align-items:center; justify-content:center; font-family:var(--font-mono); font-size:11px; color:var(--accent); pointer-events:none;";
    loaderBadge.textContent = "CARREGANDO MALHA HUMANA 3D...";
    container.appendChild(loaderBadge);

    const loader = new THREE.GLTFLoader();

    function tryLoad(idx) {
      if (!scene) return;
      if (idx >= MODEL_URLS.length) {
        const badge = document.getElementById("body3dLoaderBadge");
        if (badge) badge.textContent = "Falha ao carregar malha 3D";
        return;
      }
      loader.load(
        MODEL_URLS[idx],
        (gltf) => {
          if (!scene) return;
          const badge = document.getElementById("body3dLoaderBadge");
          if (badge) badge.remove();

          const root = gltf.scene;

          // Material biométrico obsidian-titânio anatômico (Eight Sleep / Apple Health)
          const bodyMat = new THREE.MeshStandardMaterial({
            color: 0x263038,
            metalness: 0.45,
            roughness: 0.36,
            emissive: 0x0b1916,
            emissiveIntensity: 0.42
          });

          root.traverse((obj) => {
            if (obj.isMesh) {
              obj.material = bodyMat;
              obj.frustumCulled = false;
              obj.castShadow = false;
              obj.receiveShadow = false;
            }
          });

          // human_body.glb vem exportado virado para +X; rotaciona -90° para encarar a câmera de frente
          if (idx < 3) {
            root.rotation.y = -Math.PI / 2;
          }

          // Enquadra qualquer malha .glb perfeitamente da cabeça aos pés (altura 1.92)
          root.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(root);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          box.getSize(size);
          box.getCenter(center);

          if (size.y > 0.01 && isFinite(size.y)) {
            const scale = 1.92 / size.y;
            root.scale.setScalar(scale);
            root.position.set(
              -center.x * scale,
              -box.min.y * scale - 0.98,
              -center.z * scale
            );
          } else {
            root.scale.setScalar(1.08);
            root.position.set(0, -0.98, 0);
          }

          modelRoot = root;
          scene.add(modelRoot);

          if (gltf.animations && gltf.animations.length > 0) {
            mixer = new THREE.AnimationMixer(root);
            const idleClip =
              gltf.animations.find((a) => /idle/i.test(a.name)) || gltf.animations[0];
            if (idleClip) {
              mixer.clipAction(idleClip).play();
            }
          }
        },
        undefined,
        () => tryLoad(idx + 1)
      );
    }

    tryLoad(0);
  }

  function animate() {
    rafId = requestAnimationFrame(animate);
    if (!renderer || !scene || !camera) return;

    const dt = clock ? clock.getDelta() : 0.016;
    const elapsed = clock ? clock.elapsedTime : 0;

    if (mixer) mixer.update(dt);

    // Pulso térmico suave no abdômen
    if (trunkLight) {
      const baseInt = activeSeg === "trunk" ? 2.5 : 1.5;
      trunkLight.intensity = baseInt + Math.sin(elapsed * 2.4) * 0.35;
    }

    // Anima anel de foco 3D
    if (focusBeacon && focusBeacon.visible) {
      const s = 1 + Math.sin(elapsed * 3.0) * 0.05;
      focusBeacon.scale.set(s, s, 1);
    }

    // Órbita 3D suave a 60fps
    const ease = 0.085;
    camCurrent.theta += (camTarget.theta - camCurrent.theta) * ease;
    camCurrent.phi += (camTarget.phi - camCurrent.phi) * ease;
    camCurrent.radius += (camTarget.radius - camCurrent.radius) * ease;
    camCurrent.tx += (camTarget.tx - camCurrent.tx) * ease;
    camCurrent.ty += (camTarget.ty - camCurrent.ty) * ease;
    camCurrent.tz += (camTarget.tz - camCurrent.tz) * ease;

    const sinPhi = Math.sin(camCurrent.phi);
    camera.position.set(
      camCurrent.tx + camCurrent.radius * sinPhi * Math.sin(camCurrent.theta),
      camCurrent.ty + camCurrent.radius * Math.cos(camCurrent.phi),
      camCurrent.tz + camCurrent.radius * sinPhi * Math.cos(camCurrent.theta)
    );
    camera.lookAt(camCurrent.tx, camCurrent.ty, camCurrent.tz);

    renderer.render(scene, camera);
  }

  function hitTest(ev) {
    if (!containerEl || !camera || !modelRoot || !raycaster) return null;
    const rect = containerEl.getBoundingClientRect();
    pointerNDC.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObject(modelRoot, true);
    if (hits.length > 0) {
      return classifyPointToSegment(hits[0].point);
    }
    return null;
  }

  function bindEvents(canvas) {
    canvas.addEventListener("pointerdown", (e) => {
      isDragging = true;
      pointerMoved = false;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    });

    canvas.addEventListener("pointermove", (e) => {
      if (isDragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) pointerMoved = true;
        camTarget.theta -= dx * 0.009;
        camTarget.phi = Math.max(0.55, Math.min(2.35, camTarget.phi - dy * 0.006));
        lastX = e.clientX;
        lastY = e.clientY;
      } else {
        const seg = hitTest(e);
        canvas.style.cursor = seg ? "pointer" : "grab";
      }
    });

    canvas.addEventListener("pointerup", (e) => {
      if (isDragging && !pointerMoved) {
        const seg = hitTest(e);
        if (seg && onSelectCallback) {
          onSelectCallback(seg);
        }
      }
      isDragging = false;
      try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
    });

    canvas.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault();
        camTarget.radius = Math.max(0.95, Math.min(4.4, camTarget.radius + e.deltaY * 0.002));
      },
      { passive: false }
    );
  }

  function focusSegment(segKey) {
    activeSeg = segKey || "overview";
    const preset = CAMERA_PRESETS[activeSeg] || CAMERA_PRESETS.overview;
    camTarget.theta = preset.theta;
    camTarget.phi = preset.phi;
    camTarget.radius = preset.radius;
    camTarget.tx = preset.tx;
    camTarget.ty = preset.ty;
    camTarget.tz = preset.tz;

    if (focusBeacon) {
      if (preset.beacon) {
        focusBeacon.visible = true;
        focusBeacon.position.set(preset.beacon.x, preset.beacon.y, preset.beacon.z);
        focusBeacon.material.color.setHex(preset.beacon.color);
      } else {
        focusBeacon.visible = false;
      }
    }
    return preset;
  }

  function destroy() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
    if (mixer) {
      mixer.stopAllAction();
      mixer = null;
    }
    if (renderer) {
      renderer.dispose();
      renderer = null;
    }
    scene = null;
    camera = null;
    modelRoot = null;
    focusBeacon = null;
    trunkLight = null;
    containerEl = null;
  }

  function mount(container, initialSeg, onSelect) {
    if (!window.THREE || !container) return false;
    destroy();

    const THREE = window.THREE;
    containerEl = container;
    onSelectCallback = onSelect;
    clock = new THREE.Clock();
    raycaster = new THREE.Raycaster();
    pointerNDC = new THREE.Vector2();

    const w = container.clientWidth || 380;
    const h = container.clientHeight || 540;

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 30);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.cursor = "grab";

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    setupLighting(scene);
    buildPlatform(scene);
    focusBeacon = createFocusBeacon(scene);
    loadRealHumanModel(container);

    focusSegment(initialSeg || "overview");
    Object.assign(camCurrent, camTarget);

    bindEvents(renderer.domElement);
    rafId = requestAnimationFrame(animate);
    return true;
  }

  return {
    mount,
    destroy,
    focusSegment,
    CAMERA_PRESETS
  };
})();
