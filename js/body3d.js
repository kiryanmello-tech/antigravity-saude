// ============================================================================
// K-HEALTH | REAL-TIME 3D WEBGL HUMAN BODY SCANNER (Blender MPFB2 + Three.js)
// Malha anatômica paramétrica local (assets/kiryan_body.glb) com Morph Hoje→Meta,
// OrbitControls com inércia, Zoom, Pan, Hover Scanner, Raio-X e Respiração.
// ============================================================================

window.AG_BODY3D = (function () {
  const MODEL_URLS = [
    "assets/kiryan_body.glb?v=13",
    "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r147/examples/models/gltf/Xbot.glb"
  ];

  let renderer = null;
  let scene = null;
  let camera = null;
  let controls = null;
  let resizeObserver = null;
  let rafId = null;
  let clock = null;
  let containerEl = null;
  let modelRoot = null;
  let bodyMesh = null;
  let metaMorphIdx = -1;

  // Visual helpers
  let focusBeacon = null;
  let hoverRing = null;
  let scanPlane = null;
  let trunkLight = null;
  let studioMat = null;
  let xrayMat = null;
  let wireMat = null;
  let renderMode = "studio";

  // Interaction & animation state
  let onSelectCallback = null;
  let activeSeg = "overview";
  let raycaster = null;
  let pointerNDC = null;
  let pointerDownPos = { x: 0, y: 0 };
  let autoSpin = true;
  let morphValue = 0;
  let morphPlaying = false;
  let morphPhase = 0;

  // Smooth camera fly-to tween (cancelled immediately when user drags/zooms)
  let tweenActive = false;
  const tweenGoalPos = { x: 0, y: 0.15, z: 3.1 };
  const tweenGoalTarget = { x: 0, y: 0.02, z: 0 };

  const CAMERA_PRESETS = {
    overview: {
      pos: [0.36, 0.16, 3.95],
      target: [0, -0.02, 0],
      beacon: null,
      label: "3D · ARRASTE · SCROLL ZOOM"
    },
    armR: {
      pos: [1.35, 0.34, 0.85],
      target: [0.34, 0.24, 0.0],
      beacon: { x: 0.34, y: 0.24, z: 0.02, color: 0xc6f36b, r: 0.13 },
      label: "BRAÇO DIREITO · 3D"
    },
    armL: {
      pos: [-1.35, 0.34, 0.85],
      target: [-0.34, 0.24, 0.0],
      beacon: { x: -0.34, y: 0.24, z: 0.02, color: 0xc6f36b, r: 0.13 },
      label: "BRAÇO ESQUERDO · 3D"
    },
    trunk: {
      pos: [0.46, 0.22, 1.38],
      target: [0, 0.18, 0.02],
      beacon: { x: 0, y: 0.16, z: 0.04, color: 0xff7a59, r: 0.24 },
      label: "TRONCO · ALVO PRIMÁRIO"
    },
    legR: {
      pos: [0.95, -0.32, 1.48],
      target: [0.13, -0.45, 0],
      beacon: { x: 0.13, y: -0.44, z: 0.02, color: 0xc6f36b, r: 0.16 },
      label: "PERNA DIREITA · 3D"
    },
    legL: {
      pos: [-0.95, -0.32, 1.48],
      target: [-0.13, -0.45, 0],
      beacon: { x: -0.13, y: -0.44, z: 0.02, color: 0xc6f36b, r: 0.16 },
      label: "PERNA ESQUERDA · 3D"
    }
  };

  const SEGMENT_INDEX = {
    armL: 0,
    armR: 1,
    trunk: 2,
    legL: 3,
    legR: 4
  };

  function setupLighting(sc) {
    const THREE = window.THREE;

    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x090c10, 0.68);
    sc.add(hemi);

    const key = new THREE.DirectionalLight(0xf1f5f9, 1.25);
    key.position.set(2.2, 3.2, 3.4);
    sc.add(key);

    const fill = new THREE.DirectionalLight(0x93c5fd, 0.42);
    fill.position.set(-2.4, 1.0, 2.2);
    sc.add(fill);

    const rimMint = new THREE.DirectionalLight(0xc6f36b, 1.85);
    rimMint.position.set(-2.6, 1.8, -2.2);
    sc.add(rimMint);

    const rimCool = new THREE.DirectionalLight(0x64748b, 1.25);
    rimCool.position.set(2.6, 1.2, -2.0);
    sc.add(rimCool);

    // Luz térmica coral no abdômen (diminui conforme morph vai para Meta 83 kg!)
    trunkLight = new THREE.PointLight(0xff7a59, 3.2, 1.15, 1.6);
    trunkLight.position.set(0, 0.14, 0.48);
    sc.add(trunkLight);
  }

  function buildPlatform(sc) {
    const THREE = window.THREE;
    const g = new THREE.Group();
    g.position.y = -0.98;

    const r1 = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.434, 72),
      new THREE.MeshBasicMaterial({ color: 0xc6f36b, transparent: true, opacity: 0.34, side: THREE.DoubleSide })
    );
    r1.rotation.x = -Math.PI / 2;
    g.add(r1);

    const r2 = new THREE.Mesh(
      new THREE.RingGeometry(0.66, 0.67, 72),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.1, side: THREE.DoubleSide })
    );
    r2.rotation.x = -Math.PI / 2;
    g.add(r2);

    const tickGeo = new THREE.PlaneGeometry(0.012, 0.085);
    const tickMat = new THREE.MeshBasicMaterial({ color: 0xc6f36b, transparent: true, opacity: 0.4, side: THREE.DoubleSide });
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const tick = new THREE.Mesh(tickGeo, tickMat);
      tick.rotation.x = -Math.PI / 2;
      tick.rotation.z = -a;
      tick.position.set(Math.sin(a) * 0.55, 0.001, Math.cos(a) * 0.55);
      g.add(tick);
    }

    sc.add(g);
  }

  function createVisualHelpers(sc) {
    const THREE = window.THREE;

    focusBeacon = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.006, 16, 48),
      new THREE.MeshBasicMaterial({ color: 0xc6f36b, transparent: true, opacity: 0.85 })
    );
    focusBeacon.rotation.x = Math.PI / 2;
    focusBeacon.visible = false;
    sc.add(focusBeacon);

    hoverRing = new THREE.Mesh(
      new THREE.RingGeometry(0.038, 0.052, 32),
      new THREE.MeshBasicMaterial({ color: 0xc6f36b, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthTest: false })
    );
    hoverRing.visible = false;
    hoverRing.renderOrder = 10;
    sc.add(hoverRing);

    // Anel de varredura holográfica (visível no modo Raio-X)
    scanPlane = new THREE.Mesh(
      new THREE.TorusGeometry(0.46, 0.004, 12, 64),
      new THREE.MeshBasicMaterial({ color: 0xc6f36b, transparent: true, opacity: 0.72 })
    );
    scanPlane.rotation.x = Math.PI / 2;
    scanPlane.visible = false;
    sc.add(scanPlane);
  }

  function createMaterials() {
    const THREE = window.THREE;

    studioMat = new THREE.MeshStandardMaterial({
      color: 0x2b3640,
      metalness: 0.42,
      roughness: 0.34,
      emissive: 0x0b1714,
      emissiveIntensity: 0.45
    });

    xrayMat = new THREE.MeshPhongMaterial({
      color: 0x38bdf8,
      emissive: 0x22d3ee,
      emissiveIntensity: 0.55,
      shininess: 90,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });

    wireMat = new THREE.MeshBasicMaterial({
      color: 0xc6f36b,
      wireframe: true,
      transparent: true,
      opacity: 0.52
    });
  }

  function applyRenderMode(mode) {
    renderMode = mode || "studio";
    if (!bodyMesh) return;
    if (renderMode === "xray") {
      bodyMesh.material = xrayMat;
      if (scanPlane) scanPlane.visible = true;
    } else if (renderMode === "wire") {
      bodyMesh.material = wireMat;
      if (scanPlane) scanPlane.visible = false;
    } else {
      bodyMesh.material = studioMat;
      if (scanPlane) scanPlane.visible = false;
    }
  }

  function classifyPointToSegment(pt) {
    if (!pt) return null;
    if (pt.y < -0.04) {
      return pt.x >= 0 ? "legR" : "legL";
    }
    if (pt.y >= -0.04 && pt.y <= 0.64 && Math.abs(pt.x) > 0.21) {
      return pt.x > 0 ? "armR" : "armL";
    }
    if (pt.y >= -0.04 && pt.y <= 0.64) {
      return "trunk";
    }
    return "overview";
  }

  function updateMorphUI(val) {
    const readout = document.getElementById("bodyMorphReadout");
    const slider = document.getElementById("bodyMorphSlider");
    if (slider && Math.abs(Number(slider.value) - Math.round(val * 100)) > 1) {
      slider.value = String(Math.round(val * 100));
    }
    if (readout) {
      const weight = (90.5 - val * 7.5).toFixed(1).replace(".", ",");
      const trunk = (9.2 - val * 3.7).toFixed(1).replace(".", ",");
      const tag = val < 0.05 ? "Hoje" : val > 0.95 ? "Meta" : `Simulação ${Math.round(val * 100)}%`;
      readout.textContent = `${tag}: ${weight} kg · Tronco ${trunk} kg`;
    }
  }

  function setMorph(val) {
    morphValue = Math.max(0, Math.min(1, val));
    if (bodyMesh && bodyMesh.morphTargetInfluences && metaMorphIdx >= 0) {
      bodyMesh.morphTargetInfluences[metaMorphIdx] = morphValue;
    }
    updateMorphUI(morphValue);
  }

  function loadHumanModel(container) {
    const THREE = window.THREE;
    if (!THREE.GLTFLoader) return;

    const loaderBadge = document.createElement("div");
    loaderBadge.id = "body3dLoaderBadge";
    loaderBadge.style.cssText =
      "position:absolute; inset:0; display:flex; align-items:center; justify-content:center; font-family:var(--font-mono); font-size:11px; color:#c6f36b; pointer-events:none;";
    loaderBadge.textContent = "CARREGANDO CORPO 3D PARAMÉTRICO...";
    container.appendChild(loaderBadge);

    const loader = new THREE.GLTFLoader();

    function tryLoad(idx) {
      if (!scene) return;
      if (idx >= MODEL_URLS.length) {
        const b = document.getElementById("body3dLoaderBadge");
        if (b) b.textContent = "Falha ao carregar malha 3D";
        return;
      }

      loader.load(
        MODEL_URLS[idx],
        (gltf) => {
          if (!scene) return;
          const b = document.getElementById("body3dLoaderBadge");
          if (b) b.remove();

          const root = gltf.scene;
          bodyMesh = null;
          metaMorphIdx = -1;

          root.traverse((obj) => {
            if (obj.isMesh) {
              obj.frustumCulled = false;
              obj.castShadow = false;
              obj.receiveShadow = false;
              if (!bodyMesh) bodyMesh = obj;
              if (obj.morphTargetDictionary && "Meta83kg" in obj.morphTargetDictionary) {
                metaMorphIdx = obj.morphTargetDictionary["Meta83kg"];
              } else if (obj.morphTargetInfluences && obj.morphTargetInfluences.length > 0 && metaMorphIdx < 0) {
                metaMorphIdx = 0;
              }
            }
          });

          // Centraliza e escala para altura padrão 1.94m apoiado na plataforma y=-0.98
          root.updateMatrixWorld(true);
          const box = new THREE.Box3().setFromObject(root);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          box.getSize(size);
          box.getCenter(center);

          if (size.y > 0.01 && isFinite(size.y)) {
            const scale = 1.94 / size.y;
            root.scale.setScalar(scale);
            root.position.set(
              -center.x * scale,
              -box.min.y * scale - 0.98,
              -center.z * scale
            );
          }

          modelRoot = root;
          scene.add(modelRoot);
          applyRenderMode(renderMode);
          setMorph(morphValue);
        },
        undefined,
        () => tryLoad(idx + 1)
      );
    }

    tryLoad(0);
  }

  function updateHoverTooltip(seg, clientX, clientY) {
    const tip = document.getElementById("body3dHoverTip");
    const stage = document.getElementById("body3dStage");
    if (!tip || !stage) return;

    if (!seg || seg === "overview") {
      tip.classList.remove("visible");
      return;
    }

    const idx = SEGMENT_INDEX[seg];
    const segData =
      window.AG_DATA &&
      window.AG_DATA.bioimpedance &&
      window.AG_DATA.bioimpedance.segmental &&
      window.AG_DATA.bioimpedance.segmental[idx];

    if (!segData) {
      tip.classList.remove("visible");
      return;
    }

    const rect = stage.getBoundingClientRect();
    const x = Math.min(rect.width - 175, Math.max(12, clientX - rect.left));
    const y = Math.min(rect.height - 60, Math.max(48, clientY - rect.top));

    tip.style.left = `${x}px`;
    tip.style.top = `${y}px`;
    tip.innerHTML = `<strong>${segData.region}</strong><span>Músculo ${segData.muscleKg} kg · Gordura ${segData.fatKg} kg</span>`;
    tip.classList.add("visible");
  }

  function hitTestDetailed(ev) {
    if (!containerEl || !camera || !modelRoot || !raycaster) return null;
    const rect = containerEl.getBoundingClientRect();
    pointerNDC.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNDC, camera);
    const hits = raycaster.intersectObject(modelRoot, true);
    if (hits.length > 0) {
      return {
        hit: hits[0],
        seg: classifyPointToSegment(hits[0].point)
      };
    }
    return null;
  }

  function animate() {
    rafId = requestAnimationFrame(animate);
    if (!renderer || !scene || !camera) return;

    const dt = Math.min(clock ? clock.getDelta() : 0.016, 0.05);
    const elapsed = clock ? clock.elapsedTime : 0;

    // Respiração sutil para dar vida ao modelo
    if (modelRoot) {
      const breath = 1 + Math.sin(elapsed * 1.9) * 0.0045;
      modelRoot.scale.z = modelRoot.scale.x * breath;
    }

    // Animação automática do morph (Hoje ↔ Meta) se ativada
    if (morphPlaying) {
      morphPhase += dt * 0.9;
      const v = (Math.sin(morphPhase - Math.PI / 2) + 1) * 0.5;
      setMorph(v);
    }

    // Luz térmica do tronco reduz à medida que o morph se aproxima da Meta (83 kg)
    if (trunkLight) {
      const fatFactor = 1 - morphValue * 0.72;
      const baseInt = (activeSeg === "trunk" ? 3.2 : 2.1) * fatFactor;
      trunkLight.intensity = baseInt + Math.sin(elapsed * 2.5) * 0.28 * fatFactor;
    }

    // Anel de foco pulsante
    if (focusBeacon && focusBeacon.visible) {
      const s = 1 + Math.sin(elapsed * 3.2) * 0.06;
      focusBeacon.scale.set(s, s, 1);
    }

    // Varredura Raio-X subindo e descendo
    if (scanPlane && scanPlane.visible) {
      scanPlane.position.y = Math.sin(elapsed * 1.4) * 0.92;
    }

    // Tween suave da câmera quando o usuário escolhe um segmento
    if (tweenActive && controls) {
      const ease = 0.09;
      camera.position.x += (tweenGoalPos.x - camera.position.x) * ease;
      camera.position.y += (tweenGoalPos.y - camera.position.y) * ease;
      camera.position.z += (tweenGoalPos.z - camera.position.z) * ease;

      controls.target.x += (tweenGoalTarget.x - controls.target.x) * ease;
      controls.target.y += (tweenGoalTarget.y - controls.target.y) * ease;
      controls.target.z += (tweenGoalTarget.z - controls.target.z) * ease;

      const distPos =
        Math.hypot(
          tweenGoalPos.x - camera.position.x,
          tweenGoalPos.y - camera.position.y,
          tweenGoalPos.z - camera.position.z
        );
      if (distPos < 0.012) {
        tweenActive = false;
      }
    }

    if (controls) {
      controls.autoRotate = autoSpin && !tweenActive;
      controls.update();
    }

    renderer.render(scene, camera);
  }

  function zoomBy(factor) {
    if (!camera || !controls) return;
    tweenActive = false;
    const offset = camera.position.clone().sub(controls.target);
    const nextLen = Math.max(controls.minDistance, Math.min(controls.maxDistance, offset.length() * factor));
    offset.setLength(nextLen);
    camera.position.copy(controls.target).add(offset);
    controls.update();
  }

  function bindStageUI(canvas) {
    // Cancelar fly-to se o usuário mexer no mouse/scroll
    if (controls) {
      controls.addEventListener("start", () => {
        tweenActive = false;
      });
    }

    canvas.addEventListener("pointerdown", (e) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    });

    canvas.addEventListener("pointermove", (e) => {
      if (e.buttons !== 0) {
        if (hoverRing) hoverRing.visible = false;
        updateHoverTooltip(null);
        return;
      }
      const res = hitTestDetailed(e);
      if (res && res.seg && res.seg !== "overview") {
        canvas.style.cursor = "pointer";
        if (hoverRing) {
          hoverRing.visible = true;
          hoverRing.position.copy(res.hit.point);
          if (res.hit.face) {
            const normal = res.hit.face.normal.clone().transformDirection(res.hit.object.matrixWorld);
            hoverRing.lookAt(res.hit.point.clone().add(normal));
            hoverRing.position.addScaledVector(normal, 0.008);
          }
          hoverRing.material.color.setHex(res.seg === "trunk" ? 0xff7a59 : 0xc6f36b);
        }
        updateHoverTooltip(res.seg, e.clientX, e.clientY);
      } else {
        canvas.style.cursor = "grab";
        if (hoverRing) hoverRing.visible = false;
        updateHoverTooltip(null);
      }
    });

    canvas.addEventListener("pointerleave", () => {
      if (hoverRing) hoverRing.visible = false;
      updateHoverTooltip(null);
    });

    canvas.addEventListener("pointerup", (e) => {
      const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moved < 5) {
        const res = hitTestDetailed(e);
        if (res && res.seg && onSelectCallback) {
          onSelectCallback(res.seg);
        }
      }
    });

    canvas.addEventListener("dblclick", (e) => {
      const res = hitTestDetailed(e);
      if (onSelectCallback) {
        onSelectCallback(res && res.seg ? res.seg : "overview");
      }
    });

    // Botões de modo visual (Estúdio / Raio-X / Malha)
    const toolsBar = document.getElementById("body3dToolsBar");
    if (toolsBar) {
      toolsBar.querySelectorAll("[data-body-mode]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const mode = btn.dataset.bodyMode;
          applyRenderMode(mode);
          toolsBar.querySelectorAll("[data-body-mode]").forEach((b) => b.classList.toggle("active", b === btn));
        });
      });
    }

    const spinBtn = document.getElementById("btnBodyAutoSpin");
    if (spinBtn) {
      spinBtn.classList.toggle("active", autoSpin);
      spinBtn.addEventListener("click", () => {
        autoSpin = !autoSpin;
        spinBtn.classList.toggle("active", autoSpin);
      });
    }

    const zIn = document.getElementById("btnBodyZoomIn");
    if (zIn) zIn.addEventListener("click", () => zoomBy(0.8));

    const zOut = document.getElementById("btnBodyZoomOut");
    if (zOut) zOut.addEventListener("click", () => zoomBy(1.25));

    // Slider & Play do Morph Hoje → Meta
    const slider = document.getElementById("bodyMorphSlider");
    const playBtn = document.getElementById("btnBodyMorphPlay");
    if (slider) {
      slider.addEventListener("input", () => {
        morphPlaying = false;
        if (playBtn) playBtn.textContent = "▶ Animar";
        setMorph(Number(slider.value) / 100);
      });
    }
    if (playBtn) {
      playBtn.addEventListener("click", () => {
        morphPlaying = !morphPlaying;
        playBtn.textContent = morphPlaying ? "⏸ Pausar" : "▶ Animar";
      });
    }
  }

  function focusSegment(segKey, instant = false) {
    activeSeg = segKey || "overview";
    const preset = CAMERA_PRESETS[activeSeg] || CAMERA_PRESETS.overview;

    tweenGoalPos.x = preset.pos[0];
    tweenGoalPos.y = preset.pos[1];
    tweenGoalPos.z = preset.pos[2];
    tweenGoalTarget.x = preset.target[0];
    tweenGoalTarget.y = preset.target[1];
    tweenGoalTarget.z = preset.target[2];

    if (instant && camera && controls) {
      camera.position.set(tweenGoalPos.x, tweenGoalPos.y, tweenGoalPos.z);
      controls.target.set(tweenGoalTarget.x, tweenGoalTarget.y, tweenGoalTarget.z);
      controls.update();
      tweenActive = false;
    } else {
      tweenActive = true;
    }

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
    if (resizeObserver) {
      resizeObserver.disconnect();
      resizeObserver = null;
    }
    if (controls) {
      controls.dispose();
      controls = null;
    }
    if (renderer) {
      renderer.dispose();
      renderer = null;
    }
    scene = null;
    camera = null;
    modelRoot = null;
    bodyMesh = null;
    focusBeacon = null;
    hoverRing = null;
    scanPlane = null;
    trunkLight = null;
    containerEl = null;
    morphPlaying = false;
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
    camera = new THREE.PerspectiveCamera(35, w / h, 0.05, 40);

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.cursor = "grab";

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    if (THREE.OrbitControls) {
      controls = new THREE.OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.065;
      controls.enableZoom = true;
      controls.zoomSpeed = 1.0;
      controls.enablePan = true;
      controls.panSpeed = 0.65;
      controls.minDistance = 0.85;
      controls.maxDistance = 4.6;
      controls.minPolarAngle = 0.25;
      controls.maxPolarAngle = Math.PI - 0.18;
      controls.autoRotateSpeed = 1.15;
    }

    createMaterials();
    setupLighting(scene);
    buildPlatform(scene);
    createVisualHelpers(scene);
    loadHumanModel(container);

    focusSegment(initialSeg || "overview", true);
    bindStageUI(renderer.domElement);

    // Mantém proporção perfeita ao redimensionar tela
    if (window.ResizeObserver) {
      resizeObserver = new ResizeObserver(() => {
        if (!containerEl || !renderer || !camera) return;
        const nw = containerEl.clientWidth;
        const nh = containerEl.clientHeight;
        if (nw > 0 && nh > 0) {
          camera.aspect = nw / nh;
          camera.updateProjectionMatrix();
          renderer.setSize(nw, nh);
        }
      });
      resizeObserver.observe(container);
    }

    rafId = requestAnimationFrame(animate);
    return true;
  }

  return {
    mount,
    destroy,
    focusSegment,
    setMorph,
    setRenderMode: applyRenderMode,
    CAMERA_PRESETS
  };
})();
