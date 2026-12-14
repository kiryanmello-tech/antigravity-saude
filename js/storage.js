// ============================================================================
// K-HEALTH | ESTADO LOCAL: cache no navegador + envio para a nuvem (js/cloud.js)
// ============================================================================

window.AG_STORAGE = (function () {
  // Chave antiga: só lida uma vez, para migrar o que estava neste navegador
  const LEGACY_KEY = "antigravity_kiryan_v1";
  const cacheKey = () => {
    const u = window.AG_CLOUD && window.AG_CLOUD.getUser();
    return u ? "kh_cache_" + u.id : null;
  };

  function todayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function defaultState() {
    return {
      days: {},
      workoutHistory: [],
      lastWeights: {},
      customFoods: [],
      biometrics: [],
      medicalDone: {},
      checkpointsDone: {},
      injectablesLog: [],
      measurements: {
        armR: "",
        forearmR: "",
        armL: "",
        forearmL: "",
        chest: "",
        waist: "",
        abdomen: "",
        thighR: "",
        calfR: "",
        thighL: "",
        calfL: "",
        updatedAt: ""
      }
    };
  }

  function parse(raw) {
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? Object.assign(defaultState(), parsed) : null;
    } catch (e) {
      return null;
    }
  }

  // Estado que existia só neste navegador, antes da nuvem
  function loadLegacy() {
    return parse(localStorage.getItem(LEGACY_KEY));
  }

  function loadCache() {
    const k = cacheKey();
    return k ? parse(localStorage.getItem(k)) : null;
  }

  // Junta o estado antigo deste navegador com o da nuvem, sem perder nada:
  // dias/refeições, treinos, pesagens e alimentos são unidos por id.
  function mergeLegacy(cloud, legacy) {
    const out = normalize(JSON.parse(JSON.stringify(cloud)));
    const unionById = (a, b) => {
      const seen = new Set((a || []).map((x) => x && x.id));
      return (a || []).concat((b || []).filter((x) => x && !seen.has(x.id)));
    };
    Object.entries(legacy.days || {}).forEach(([date, ld]) => {
      const cd = out.days[date];
      if (!cd) { out.days[date] = ld; return; }
      cd.meals = unionById(cd.meals, ld.meals);
      cd.waterMl = Math.max(Number(cd.waterMl) || 0, Number(ld.waterMl) || 0);
      cd.protocolDone = Object.assign({}, ld.protocolDone, cd.protocolDone);
      ["sleepHours", "sleepQuality", "bpSys", "bpDia", "dailyNote"].forEach((k) => {
        if (!cd[k] && ld[k]) cd[k] = ld[k];
      });
    });
    out.workoutHistory = unionById(out.workoutHistory, legacy.workoutHistory);
    out.biometrics = unionById(out.biometrics, legacy.biometrics).sort((x, y) => String(x.date).localeCompare(String(y.date)));
    out.customFoods = unionById(out.customFoods, legacy.customFoods);
    out.injectablesLog = unionById(out.injectablesLog, legacy.injectablesLog);
    out.lastWeights = Object.assign({}, legacy.lastWeights, out.lastWeights);
    out.medicalDone = Object.assign({}, legacy.medicalDone, out.medicalDone);
    out.checkpointsDone = Object.assign({}, legacy.checkpointsDone, out.checkpointsDone);
    const m = out.measurements || {};
    Object.entries(legacy.measurements || {}).forEach(([k, v]) => { if (!m[k] && v) m[k] = v; });
    out.measurements = m;
    return out;
  }

  // Cada navegador junta seus dados antigos uma única vez por conta
  function legacyPending() {
    const u = window.AG_CLOUD && window.AG_CLOUD.getUser();
    if (!u || localStorage.getItem("kh_migrated_" + u.id)) return null;
    return loadLegacy();
  }
  function markLegacyMerged() {
    const u = window.AG_CLOUD && window.AG_CLOUD.getUser();
    if (u) localStorage.setItem("kh_migrated_" + u.id, new Date().toISOString());
  }

  function normalize(obj) {
    return Object.assign(defaultState(), obj || {});
  }

  function save(state) {
    const k = cacheKey();
    if (k) {
      try { localStorage.setItem(k, JSON.stringify(state)); } catch (e) { console.error(e); }
    }
    if (window.AG_CLOUD) window.AG_CLOUD.queueSave(state);
  }

  function ensureDay(state, dateStr) {
    if (!state.days[dateStr]) {
      state.days[dateStr] = {
        meals: [],
        waterMl: 0,
        protocolDone: {},
        workoutDraft: null,
        sleepHours: "",
        sleepQuality: 0,
        bpSys: "",
        bpDia: "",
        dailyNote: ""
      };
    }
    return state.days[dateStr];
  }

  function exportJSON(state) {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `k-health-kiryan-backup-${todayISO()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function importJSON(file, callback) {
    const reader = new FileReader();
    reader.onload = function (ev) {
      try {
        const parsed = JSON.parse(ev.target.result);
        if (!parsed || typeof parsed !== "object" || !parsed.days) {
          callback(new Error("Arquivo de backup inválido."));
          return;
        }
        const merged = Object.assign(defaultState(), parsed);
        save(merged);
        callback(null, merged);
      } catch (err) {
        callback(err);
      }
    };
    reader.readAsText(file);
  }

  return {
    todayISO,
    defaultState,
    normalize,
    loadLegacy,
    loadCache,
    mergeLegacy,
    legacyPending,
    markLegacyMerged,
    save,
    ensureDay,
    exportJSON,
    importJSON
  };
})();
