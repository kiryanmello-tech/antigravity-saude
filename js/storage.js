// ============================================================================
// ANTIGRAVITY OS | PERSISTÊNCIA HÍBRIDA (Arquivo JSON Local + localStorage)
// ============================================================================

window.AG_STORAGE = (function () {
  const STORAGE_KEY = "antigravity_kiryan_v1";
  let storageMode = "localStorage"; // "file" | "localStorage"
  let onModeChange = null;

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
      biometrics: [
        {
          id: "bio-baseline",
          date: "2026-11-20",
          weight: 90.5,
          trunkFat: 9.2,
          muscle: 68.0,
          bpSys: null,
          bpDia: null,
          sleepHours: null,
          sleepQuality: null,
          note: "Baseline RelaxFit (Master Plan)"
        }
      ],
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

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return Object.assign(defaultState(), parsed);
    } catch (e) {
      console.error("Erro ao carregar localStorage:", e);
      return defaultState();
    }
  }

  function syncFromServer(callback) {
    if (window.location.protocol !== "http:" && window.location.protocol !== "https:") {
      storageMode = "localStorage";
      if (onModeChange) onModeChange(storageMode);
      return;
    }
    const hadLocal = !!localStorage.getItem(STORAGE_KEY);
    fetch("/api/state")
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (!res) {
          // Ambiente estático (ex.: GitHub Pages): usa localStorage e puxa seed inicial do db/antigravity_db.json se vazio
          storageMode = "localStorage";
          if (onModeChange) onModeChange(storageMode);
          if (!hadLocal) {
            fetch("./db/antigravity_db.json")
              .then((r2) => (r2.ok ? r2.json() : null))
              .then((seed) => {
                if (seed && typeof seed === "object" && seed.days) {
                  const merged = Object.assign(defaultState(), seed);
                  try {
                    localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
                  } catch (_) {}
                  if (callback) callback(merged);
                }
              })
              .catch(() => {});
          }
          return;
        }
        storageMode = "file";
        if (onModeChange) onModeChange(storageMode);
        if (res.exists && res.data && typeof res.data === "object") {
          const merged = Object.assign(defaultState(), res.data);
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
          } catch (_) {}
          if (callback) callback(merged);
        } else {
          // Primeira vez: grava o estado atual no arquivo local
          saveToServer(load());
        }
      })
      .catch(() => {
        storageMode = "localStorage";
        if (onModeChange) onModeChange(storageMode);
      });
  }

  function saveToServer(state) {
    if (window.location.protocol !== "http:" && window.location.protocol !== "https:") return;
    fetch("/api/state", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(state)
    })
      .then((r) => {
        if (r.ok) {
          storageMode = "file";
          if (onModeChange) onModeChange(storageMode);
        }
      })
      .catch(() => {});
  }

  function save(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error("Erro ao salvar localStorage:", e);
    }
    saveToServer(state);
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
    a.download = `antigravity-kiryan-backup-${todayISO()}.json`;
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

  function getMode() {
    return storageMode;
  }

  function setModeListener(fn) {
    onModeChange = fn;
  }

  return {
    todayISO,
    load,
    save,
    syncFromServer,
    ensureDay,
    exportJSON,
    importJSON,
    getMode,
    setModeListener
  };
})();
