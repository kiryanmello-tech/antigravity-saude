// ============================================================================
// K-HEALTH | APLICAÇÃO PRINCIPAL (EDITORIAL ATHLETIC + TREINOS FLEXÍVEIS)
// ============================================================================

(function () {
  const DATA = window.AG_DATA;
  const STORE = window.AG_STORAGE;
  const CHARTS = window.AG_CHARTS;

  const CLOUD = window.AG_CLOUD;
  let state = STORE.defaultState();
  let activeDate = STORE.todayISO();
  let activeTab = "dashboard";
  // Pode ser "day-1".."day-0" OU "extra-tonus", "extra-spinning", "extra-futebol", "extra-custom", etc.
  let selectedWorkoutKey = "day-" + new Date(activeDate + "T12:00:00").getDay();
  let workoutSubTab = "logger";
  let historyFilter = "all";
  let foodSearch = "";
  let foodPortion = 1;
  let foodMealTarget = "Almoço";
  let selectedBodySegment = "overview";

  const SEGMENT_MAP = {
    armL:  { idx: 0, fields: [{ key: "armL", label: "Bíceps Esq. (cm)", ph: "Ex.: 38.5" }, { key: "forearmL", label: "Antebraço Esq. (cm)", ph: "Ex.: 29.5" }] },
    armR:  { idx: 1, fields: [{ key: "armR", label: "Bíceps Dir. (cm)", ph: "Ex.: 39.0" }, { key: "forearmR", label: "Antebraço Dir. (cm)", ph: "Ex.: 30.0" }] },
    trunk: { idx: 2, fields: [{ key: "chest", label: "Tórax / Peito (cm)", ph: "Ex.: 106.0" }, { key: "waist", label: "Cintura (cm)", ph: "Ex.: 88.0" }, { key: "abdomen", label: "Abdômen / Umbigo (cm)", ph: "Ex.: 93.0" }] },
    legL:  { idx: 3, fields: [{ key: "thighL", label: "Coxa Esq. (cm)", ph: "Ex.: 60.0" }, { key: "calfL", label: "Panturrilha Esq. (cm)", ph: "Ex.: 39.0" }] },
    legR:  { idx: 4, fields: [{ key: "thighR", label: "Coxa Dir. (cm)", ph: "Ex.: 60.5" }, { key: "calfR", label: "Panturrilha Dir. (cm)", ph: "Ex.: 39.0" }] }
  };
  const SEGMENT_KEYS = ["armL", "armR", "trunk", "legL", "legR"];

  let restSeconds = 0;
  let restInterval = null;

  // Tema (Carbon Dark default / Swiss Paper Light)
  const savedTheme = localStorage.getItem("kh_theme") || "light";
  document.documentElement.setAttribute("data-theme", savedTheme);

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatDateBR(iso) {
    if (!iso) return "";
    const [y, m, d] = iso.split("-");
    return `${d}/${m}/${y}`;
  }

  function formatDateLongBR(iso) {
    if (!iso) return "";
    const d = new Date(iso + "T12:00:00");
    const days = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
    const months = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
    return `${days[d.getDay()]}, ${String(d.getDate()).padStart(2, "0")} ${months[d.getMonth()]}`;
  }

  function daysBetween(isoA, isoB) {
    if (!isoA || !isoB) return null;
    const a = new Date(isoA + "T12:00:00");
    const b = new Date(isoB + "T12:00:00");
    return Math.round((b - a) / (1000 * 60 * 60 * 24));
  }

  function getDayOfWeek(iso) {
    return new Date(iso + "T12:00:00").getDay();
  }

  function shiftDate(iso, deltaDays) {
    const d = new Date(iso + "T12:00:00");
    d.setDate(d.getDate() + deltaDays);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function getWorkoutTemplate(key) {
    if (key && key.startsWith("extra-")) {
      return DATA.extraWorkouts[key] || DATA.extraWorkouts["extra-tonus-full"];
    }
    const dow = key && key.startsWith("day-") ? Number(key.replace("day-", "")) : getDayOfWeek(activeDate);
    return DATA.workouts[dow] || DATA.workouts[1];
  }

  function getNutritionTarget(iso) {
    const dow = getDayOfWeek(iso);
    return dow === 0 || dow === 6 ? DATA.nutritionTargets.weekend : DATA.nutritionTargets.weekday;
  }

  function calcDayMacros(dayData) {
    return (dayData.meals || []).reduce(
      (acc, m) => {
        acc.kcal += Number(m.kcal) || 0;
        acc.protein += Number(m.protein) || 0;
        acc.carbs += Number(m.carbs) || 0;
        acc.fat += Number(m.fat) || 0;
        return acc;
      },
      { kcal: 0, protein: 0, carbs: 0, fat: 0 }
    );
  }

  function calcDailyScore(iso) {
    const dayData = STORE.ensureDay(state, iso);
    const target = getNutritionTarget(iso);
    const macros = calcDayMacros(dayData);
    const protPct = Math.min(100, (macros.protein / target.protein) * 100);
    const waterPct = Math.min(100, (dayData.waterMl / target.waterMl) * 100);
    const protoCount = DATA.protocolSchedule.length;
    const protoDone = DATA.protocolSchedule.filter((p) => dayData.protocolDone[p.id]).length;
    const protoPct = (protoDone / protoCount) * 100;
    const loggedToday = state.workoutHistory.some((w) => w.date === iso);
    const workoutPct = loggedToday ? 100 : 0;
    return Math.round(protPct * 0.3 + waterPct * 0.2 + protoPct * 0.25 + workoutPct * 0.25);
  }

  function classifyBP(sys, dia) {
    const s = Number(sys);
    const d = Number(dia);
    if (!s || !d) return null;
    if (s < 120 && d < 80) return { label: "PA Ótima", cls: "tag-ok" };
    if (s < 130 && d < 85) return { label: "PA Normal", cls: "tag" };
    if (s < 140 && d < 90) return { label: "PA Limítrofe", cls: "tag-warn" };
    return { label: "PA Elevada", cls: "tag-signal" };
  }

  function showToast(msg) {
    const container = document.getElementById("toastContainer");
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => el.remove(), 2800);
  }

  function persist() {
    STORE.save(state);
  }

  const SYNC_LABELS = {
    saved: ["Sincronizado", "Salvo na nuvem. Aparece igual no celular e no PC."],
    saving: ["Salvando…", "Enviando para a nuvem."],
    offline: ["Sem internet", "Salvo neste aparelho. Envia sozinho quando a internet voltar."],
    error: ["Erro ao salvar", "Não consegui salvar na nuvem; vou tentar de novo em instantes."]
  };
  function updateSyncBadge(status) {
    const textEl = document.getElementById("dbStatusText");
    const pillEl = document.getElementById("dbStatusPill");
    if (!textEl || !pillEl) return;
    const [label, title] = SYNC_LABELS[status] || SYNC_LABELS.saved;
    textEl.textContent = label;
    pillEl.title = title;
    pillEl.dataset.status = status;
  }
  CLOUD.onStatus(updateSyncBadge);

  function getSeason2026Stats() {
    const base = DATA.season2026;
    const monthly = base.monthlyMinutes.slice();
    let extraSessions = 0;
    let extraMinutes = 0;
    let extraKcal = 0;

    (state.workoutHistory || []).forEach((w) => {
      if (w.date && w.date.startsWith("2026-")) {
        const mIdx = parseInt(w.date.slice(5, 7), 10) - 1;
        const mins = Number(w.durationMin) || 55;
        const kcal = Number(w.kcalBurned) || base.avgKcalPerSession;
        extraSessions += 1;
        extraMinutes += mins;
        extraKcal += kcal;
        if (mIdx >= 0 && mIdx < 12) {
          monthly[mIdx] += mins;
        }
      }
    });

    const totalSessions = base.baseSessions + extraSessions;
    const totalMinutes = base.baseMinutes + extraMinutes;
    const totalHours = totalMinutes / 60;
    const totalKcal = base.baseKcal + extraKcal;
    const activeMonthIdx = activeDate.startsWith("2026-")
      ? parseInt(activeDate.slice(5, 7), 10) - 1
      : 10;
    const currentMonthMin = monthly[activeMonthIdx] || 0;
    const remainingToRecord = Math.max(0, base.recordMinutes - currentMonthMin);

    return {
      totalSessions,
      totalMinutes,
      totalHours,
      totalKcal,
      monthly,
      activeMonthIdx,
      currentMonthMin,
      recordMinutes: base.recordMinutes,
      remainingToRecord,
      beatRecord: currentMonthMin > base.recordMinutes
    };
  }

  function renderSeason2026Card() {
    const s = getSeason2026Stats();
    const monthNames = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
    const mName = monthNames[s.activeMonthIdx] || "Novembro";

    return `
      <section class="panel stack-md">
        <div class="panel-header" style="margin-bottom:0; flex-wrap:wrap;">
          <div>
            <span class="eyebrow">SAÚDE HUAWEI + K-HEALTH</span>
            <div class="panel-title">Temporada 2026</div>
            <div class="panel-sub">Atualiza automaticamente a cada treino salvo · Média ~589 kcal/sessão</div>
          </div>
          ${s.beatRecord
            ? `<span class="tag tag-volt">RECORDE DE SETEMBRO BATIDO EM ${mName.toUpperCase()}</span>`
            : `<span class="tag">FALTAM ${Math.round(s.remainingToRecord)} MIN EM ${mName.toUpperCase()} P/ BATER SETEMBRO</span>`}
        </div>

        <div class="grid-3">
          <div class="block-card">
            <span class="eyebrow">DURAÇÃO TOTAL 2026</span>
            <div class="kpi-num">${s.totalHours.toFixed(2).replace(".", ",")}h</div>
            <div class="panel-sub">${mName}: ${Math.round(s.currentMonthMin)} min</div>
          </div>
          <div class="block-card">
            <span class="eyebrow">TREINOS NO ANO</span>
            <div class="kpi-num">${s.totalSessions}</div>
            <div class="panel-sub">Base Huawei 112 + ${s.totalSessions - 112} registrados</div>
          </div>
          <div class="block-card">
            <span class="eyebrow">CALORIAS OXIDADAS</span>
            <div class="kpi-num">${Math.round(s.totalKcal).toLocaleString("pt-BR")}</div>
            <div class="panel-sub">kcal acumuladas na temporada</div>
          </div>
        </div>

        ${CHARTS.seasonBarChart(s.monthly, s.recordMinutes, s.activeMonthIdx)}
      </section>
    `;
  }

  // ---- REST TIMER ----
  function startRestTimer(seconds) {
    if (!seconds || seconds <= 0) return;
    restSeconds = seconds;
    const bar = document.getElementById("restTimerBar");
    bar.classList.remove("hidden");
    updateTimerDisplay();
    if (restInterval) clearInterval(restInterval);
    restInterval = setInterval(() => {
      restSeconds--;
      if (restSeconds <= 0) {
        clearInterval(restInterval);
        restInterval = null;
        restSeconds = 0;
        updateTimerDisplay();
        showToast("Descanso concluído — próxima série!");
      } else {
        updateTimerDisplay();
      }
    }, 1000);
  }

  function stopRestTimer() {
    if (restInterval) clearInterval(restInterval);
    restInterval = null;
    restSeconds = 0;
    document.getElementById("restTimerBar").classList.add("hidden");
  }

  function updateTimerDisplay() {
    const mm = String(Math.floor(restSeconds / 60)).padStart(2, "0");
    const ss = String(restSeconds % 60).padStart(2, "0");
    document.getElementById("timerDigits").textContent = `${mm}:${ss}`;
  }

  // ---- WORKOUT DRAFT BUILDER (Flexível: dia da semana OU modalidade extra) ----
  function ensureWorkoutDraft(dayData, workoutKey) {
    if (dayData.workoutDraft && dayData.workoutDraft.workoutKey === workoutKey) {
      return dayData.workoutDraft;
    }
    const plan = getWorkoutTemplate(workoutKey);
    const isExtra = workoutKey.startsWith("extra-");
    dayData.workoutDraft = {
      workoutKey,
      dayOfWeek: isExtra ? getDayOfWeek(activeDate) : Number(workoutKey.replace("day-", "")),
      title: plan.title,
      type: plan.type,
      simpleLog: !!plan.simpleLog,
      isCustom: !!plan.isCustom,
      intensity: "Intensa",
      durationMin: plan.defaultMinutes || 55,
      kcalBurned: plan.defaultKcal || DATA.season2026.avgKcalPerSession,
      notes: "",
      exercises: (plan.exercises || []).map((ex) => {
        const lastW = state.lastWeights[ex.id] !== undefined ? state.lastWeights[ex.id] : ex.defaultWeight;
        const setRows = [];
        for (let i = 0; i < ex.sets; i++) {
          setRows.push({ weight: lastW, reps: ex.reps, done: false });
        }
        return {
          id: ex.id,
          name: ex.name,
          rest: ex.rest,
          rir: ex.rir,
          sets: setRows
        };
      })
    };
    return dayData.workoutDraft;
  }

  const UI = () => DATA.ui || {};
  const TAB_META = {
    get dashboard() { return { title: "Painel de Controle", sub: UI().dashSub || "" }; },
    workouts: { title: "Treinos & Modalidades", sub: "Siga a planilha ou escolha Tonus Gym, Spinning, Futebol, Cardio ou Treino Livre em qualquer dia" },
    get diet() { return { title: "Dieta & Proteína", sub: UI().dietSub || "" }; },
    protocol: { title: "Protocolo & Sono", sub: "Medicação, suplementação, corte de cafeína (14h) e pressão arterial" },
    get body() { return { title: "Bioimpedância & Metas", sub: UI().bodySub || "" }; },
    get medical() { return { title: "Exames & Médica", sub: UI().medicalSub || "" }; }
  };

  function updateHeader() {
    const meta = TAB_META[activeTab];
    document.getElementById("pageTitle").textContent = meta.title;
    document.getElementById("pageSubtitle").textContent = meta.sub;
    document.getElementById("activeDateInput").value = activeDate;
    document.getElementById("activeDayBadge").textContent =
      activeDate === STORE.todayISO() ? "HOJE" : formatDateBR(activeDate);

    document.querySelectorAll(".nav-item").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === activeTab);
    });
  }

  // ============================================================================
  // 1. PAINEL HOJE
  // ============================================================================
  function renderDashboard() {
    const dayData = STORE.ensureDay(state, activeDate);
    const target = getNutritionTarget(activeDate);
    const macros = calcDayMacros(dayData);
    const dow = getDayOfWeek(activeDate);
    const scheduledWorkout = DATA.workouts[dow];
    const logsOnDate = state.workoutHistory.filter((w) => w.date === activeDate);
    const loggedToday = logsOnDate[logsOnDate.length - 1];

    const protocolCount = DATA.protocolSchedule.length;
    const protocolDone = DATA.protocolSchedule.filter((p) => dayData.protocolDone[p.id]).length;

    const protPct = Math.min(100, (macros.protein / target.protein) * 100);
    const kcalPct = Math.min(100, (macros.kcal / target.kcal) * 100);
    const waterPct = Math.min(100, (dayData.waterMl / target.waterMl) * 100);
    const protoPct = Math.min(100, (protocolDone / protocolCount) * 100);
    const dailyScore = calcDailyScore(activeDate);

    const latestBio = state.biometrics[state.biometrics.length - 1] || {};
    const fmtKg = (v) => (v != null && v !== "" && !isNaN(Number(v)) ? Number(v).toFixed(1) + "kg" : "—");

    return `
      <div class="stack-xl">
        <!-- HERO SPLIT -->
        <div class="hero-split">
          <section class="panel hero-panel">
            <div class="hero-top">
              <div>
                <span class="eyebrow">${formatDateLongBR(activeDate).toUpperCase()}</span>
                <h1 class="hero-title">Prontidão & Execução</h1>
                <p class="panel-sub" style="margin-top:8px; max-width:460px;">
                  ${Math.max(0, Math.round(target.protein - macros.protein)) > 0
                    ? `Faltam <strong>${Math.max(0, Math.round(target.protein - macros.protein))}g de proteína</strong> e <strong>${Math.max(0, (target.waterMl - dayData.waterMl) / 1000).toFixed(2)}L de água</strong> para fechar a meta de hoje.`
                    : `Meta proteica batida hoje. Mantenha hidratação alta e corte de cafeína às 14:00.`}
                </p>
              </div>
              <div class="hero-big-score">
                <div class="score-ring" style="--p:${dailyScore}" role="img" aria-label="Score do dia: ${dailyScore}%">
                  <div class="score-ring-inner">
                    <div class="big-num">${dailyScore}<small>%</small></div>
                    <span class="eyebrow">score do dia</span>
                  </div>
                </div>
              </div>
            </div>

            <div class="chip-row">
              <button class="btn btn-volt btn-sm" data-action="quick-shake">+ Shake AntiGravity (35,5g)</button>
              <button class="btn btn-outline btn-sm" data-action="add-water" data-ml="500">+500 ml Água</button>
              <button class="btn btn-ghost btn-sm" data-action="add-water" data-ml="250">+250 ml</button>
              <button class="btn btn-ghost btn-sm" data-action="go-tab" data-tab="diet">+ Refeição</button>
              <button class="btn btn-ghost btn-sm" data-action="go-tab" data-tab="protocol">Protocolo</button>
            </div>
          </section>

          <!-- TREINO DO DIA (COM TROCA RÁPIDA DE MODALIDADE) -->
          <section class="panel stack-md" style="justify-content:space-between;">
            <div class="stack-sm">
              <div class="panel-header" style="margin-bottom:0;">
                <div>
                  <span class="eyebrow">${loggedToday ? "REGISTRADO EM " + formatDateBR(activeDate) : "SUGESTÃO DA PLANILHA · " + scheduledWorkout.dayName.toUpperCase()}</span>
                  <div class="panel-title">${loggedToday ? escapeHtml(loggedToday.title) : scheduledWorkout.title}</div>
                </div>
                ${loggedToday
                  ? `<span class="tag tag-volt">CONCLUÍDO</span>`
                  : `<span class="tag">PENDENTE</span>`}
              </div>
              <p class="panel-sub">
                ${loggedToday
                  ? `${loggedToday.durationMin} min · ${loggedToday.kcalBurned || 0} kcal${loggedToday.notes ? " · " + escapeHtml(loggedToday.notes) : ""}`
                  : `${scheduledWorkout.type} · ${scheduledWorkout.duration} — ${scheduledWorkout.focus}`}
              </p>
            </div>

            <div class="stack-sm">
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button class="btn btn-volt" style="flex:1;" data-action="go-today-workout">
                  ${loggedToday ? "Registrar Outro / Editar" : "Iniciar Treino da Planilha"}
                </button>
                <button class="btn btn-outline" data-action="go-extra-workout" data-key="extra-tonus-full">
                  Fiz Tonus Gym
                </button>
              </div>
              <div class="chip-row">
                <button class="link-btn" data-action="go-extra-workout" data-key="extra-tonus-low">Low Body</button>
                <span class="meta-sep">·</span>
                <button class="link-btn" data-action="go-extra-workout" data-key="extra-tonus-abs">Abs & Glúteos</button>
                <span class="meta-sep">·</span>
                <button class="link-btn" data-action="go-extra-workout" data-key="extra-tonus-upper">Upper</button>
                <span class="meta-sep">·</span>
                <button class="link-btn" data-action="go-extra-workout" data-key="extra-velocity">Velocity</button>
                <span class="meta-sep">·</span>
                <button class="link-btn" data-action="go-extra-workout" data-key="extra-futebol">Futebol</button>
                <span class="meta-sep">·</span>
                <button class="link-btn" data-action="go-extra-workout" data-key="extra-custom">Livre</button>
              </div>
            </div>
          </section>
        </div>

        <!-- ARCHITECTURAL 4-COL KPI STRIP -->
        <section class="kpi-strip">
          <div class="kpi-cell">
            <span class="eyebrow">PROTEÍNA</span>
            <div class="kpi-num">${Math.round(macros.protein)}<span style="font-size:16px; color:var(--ink-2)">g</span></div>
            <div class="stack-sm">
              <div class="track"><div class="track-fill" style="width:${protPct}%"></div></div>
              <div class="kpi-foot"><span>Meta ${target.protein}g</span><span>${Math.round(protPct)}%</span></div>
            </div>
          </div>

          <div class="kpi-cell">
            <span class="eyebrow">CALORIAS</span>
            <div class="kpi-num">${Math.round(macros.kcal)}</div>
            <div class="stack-sm">
              <div class="track"><div class="track-fill track-fill-ink" style="width:${kcalPct}%"></div></div>
              <div class="kpi-foot"><span>Alvo ${target.kcalRange}</span><span>${Math.round(kcalPct)}%</span></div>
            </div>
          </div>

          <div class="kpi-cell">
            <span class="eyebrow">HIDRATAÇÃO</span>
            <div class="kpi-num">${(dayData.waterMl / 1000).toFixed(2)}<span style="font-size:16px; color:var(--ink-2)">L</span></div>
            <div class="stack-sm">
              <div class="track"><div class="track-fill" style="width:${waterPct}%"></div></div>
              <div class="kpi-foot"><span>Meta ${(target.waterMl / 1000).toFixed(1)}L</span><span>${Math.round(waterPct)}%</span></div>
            </div>
          </div>

          <div class="kpi-cell">
            <span class="eyebrow">PROTOCOLO</span>
            <div class="kpi-num">${protocolDone}<span style="font-size:18px; color:var(--ink-3)">/${protocolCount}</span></div>
            <div class="stack-sm">
              <div class="track"><div class="track-fill track-fill-ink" style="width:${protoPct}%"></div></div>
              <div class="kpi-foot"><span>Horários & Supl.</span><span>${Math.round(protoPct)}%</span></div>
            </div>
          </div>
        </section>

        <!-- TEMPORADA 2026 -->
        ${renderSeason2026Card()}

        <!-- RECOMPOSIÇÃO + CHECKPOINTS -->
        <div class="grid-2">
          <section class="panel stack-md">
            <div class="panel-header" style="margin-bottom:0;">
              <div>
                <span class="eyebrow">COMPOSIÇÃO CORPORAL</span>
                <div class="panel-title">Status da Recomposição</div>
              </div>
              <button class="btn btn-outline btn-sm" data-action="go-tab" data-tab="body">Ver Corpo</button>
            </div>
            <div class="grid-3">
              <div class="block-card">
                <span class="eyebrow">PESO ATUAL</span>
                <div class="kpi-num" style="font-size:26px;">${fmtKg(latestBio.weight)}</div>
                <div class="panel-sub">Meta: ${UI().weightGoal || "—"}</div>
              </div>
              <div class="block-card" style="border-color:var(--signal);">
                <span class="eyebrow" style="color:var(--signal)">TRONCO (ALVO)</span>
                <div class="kpi-num big-num-signal" style="font-size:26px;">${fmtKg(latestBio.trunkFat)}</div>
                <div class="panel-sub">Meta: ${UI().trunkGoal || "—"}</div>
              </div>
              <div class="block-card">
                <span class="eyebrow">MÚSCULO</span>
                <div class="kpi-num" style="font-size:26px;">${fmtKg(latestBio.muscle)}</div>
                <div class="panel-sub">Meta: ${UI().muscleGoal || "—"}</div>
              </div>
            </div>
            ${UI().dashNotice ? `<div class="notice">${UI().dashNotice}</div>` : ""}
          </section>

          <section class="panel stack-sm">
            <div class="panel-header" style="margin-bottom:4px;">
              <div>
                <span class="eyebrow">TRIMESTRE ${DATA.profile.quarterLabel.toUpperCase()}</span>
                <div class="panel-title">Checkpoints Mensais</div>
              </div>
            </div>
            ${DATA.checkpoints
              .map((cp) => {
                const checked = !!state.checkpointsDone[cp.id];
                return `
                  <label class="protocol-item ${checked ? "done" : ""}" style="cursor:pointer;">
                    <input type="checkbox" class="set-check" data-action="toggle-checkpoint" data-id="${cp.id}" ${checked ? "checked" : ""} />
                    <div>
                      <div style="font-weight:600; font-size:13.5px;">${cp.month}</div>
                      <div class="panel-sub">${cp.target}</div>
                    </div>
                  </label>
                `;
              })
              .join("")}
          </section>
        </div>
      </div>
    `;
  }

  // ============================================================================
  // 2. TREINOS & MODALIDADES FLEXÍVEIS
  // ============================================================================
  function renderWorkouts() {
    const dayOrder = [1, 2, 3, 4, 5, 6, 0];
    const extraList = Object.values(DATA.extraWorkouts);
    const dayData = STORE.ensureDay(state, activeDate);
    const plan = getWorkoutTemplate(selectedWorkoutKey);

    const subTabsHtml = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px;">
        <div class="chip-row">
          <button class="btn ${workoutSubTab === "logger" ? "btn-volt" : "btn-outline"} btn-sm" data-action="workout-subtab" data-sub="logger">
            Registrar Treino
          </button>
          <button class="btn ${workoutSubTab === "history" ? "btn-volt" : "btn-outline"} btn-sm" data-action="workout-subtab" data-sub="history">
            Histórico (${state.workoutHistory.length})
          </button>
        </div>
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <span class="tag">DATA DO REGISTRO: ${formatDateBR(activeDate)}</span>
          <button class="btn btn-ghost btn-sm" data-action="set-date-yesterday">Mudar p/ Ontem (${formatDateBR(shiftDate(STORE.todayISO(), -1))})</button>
        </div>
      </div>
    `;

    if (workoutSubTab === "history") {
      const filtered = state.workoutHistory
        .slice()
        .sort((a, b) => b.date.localeCompare(a.date))
        .filter((w) => historyFilter === "all" || (w.type || "").toLowerCase().includes(historyFilter.toLowerCase()));

      return `
        <div class="stack-xl">
          ${subTabsHtml}
          ${renderSeason2026Card()}
          <section class="panel stack-md">
            <div class="panel-header" style="margin-bottom:0; flex-wrap:wrap;">
              <div>
                <span class="eyebrow">DIÁRIO DE TREINOS</span>
                <div class="panel-title">Sessões Registradas</div>
              </div>
              <select id="historyFilterSelect" style="width:auto;">
                <option value="all" ${historyFilter === "all" ? "selected" : ""}>Todas as modalidades</option>
                <option value="Tonus" ${historyFilter === "Tonus" ? "selected" : ""}>Tonus Gym</option>
                <option value="Velocity" ${historyFilter === "Velocity" ? "selected" : ""}>Velocity (Spinning)</option>
                <option value="Musculação" ${historyFilter === "Musculação" ? "selected" : ""}>Musculação</option>
                <option value="Esporte" ${historyFilter === "Esporte" ? "selected" : ""}>Futebol / Peteca</option>
                <option value="Cardio" ${historyFilter === "Cardio" ? "selected" : ""}>Cardio / Corrida</option>
                <option value="Personalizado" ${historyFilter === "Personalizado" ? "selected" : ""}>Treino Livre</option>
              </select>
            </div>

            ${filtered.length === 0
              ? `<div class="notice">Nenhum treino registrado ainda para este filtro. Escolha qualquer modalidade na aba <strong>Registrar Treino</strong> e salve!</div>`
              : `<div class="stack-md">
                  ${filtered
                    .map(
                      (log) => `
                    <div class="block-card">
                      <div class="block-head">
                        <div>
                          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
                            <span class="tag tag-volt">${formatDateBR(log.date)}</span>
                            <strong style="font-family:var(--font-display); font-size:15px;">${escapeHtml(log.title)}</strong>
                            <span class="tag">${log.durationMin || 50} min</span>
                            ${log.kcalBurned ? `<span class="tag">${Math.round(log.kcalBurned)} kcal</span>` : ""}
                            ${log.intensity ? `<span class="tag">${escapeHtml(log.intensity)}</span>` : ""}
                            ${log.totalVolumeKg > 0 ? `<span class="tag">Vol: ${Math.round(log.totalVolumeKg).toLocaleString("pt-BR")} kg</span>` : ""}
                          </div>
                          ${log.notes ? `<div class="panel-sub" style="margin-top:5px;">Nota: ${escapeHtml(log.notes)}</div>` : ""}
                        </div>
                        <button class="btn-danger" data-action="delete-workout-log" data-id="${log.id}">Excluir</button>
                      </div>
                      ${(log.exercises || []).length > 0 ? `
                        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(220px, 1fr)); gap:8px;">
                          ${log.exercises
                            .map((ex) => {
                              const doneSets = ex.sets.filter((s) => s.done);
                              const summary = doneSets.length > 0
                                ? doneSets.map((s) => `${s.weight}kg×${s.reps}`).join(" · ")
                                : "Concluído";
                              return `
                                <div style="background:var(--surface); padding:10px 12px; border-radius:10px;">
                                  <div style="font-size:12px; font-weight:600;">${escapeHtml(ex.name)}</div>
                                  <div class="preset-macros" style="margin-top:2px;">${summary}</div>
                                </div>
                              `;
                            })
                            .join("")}
                        </div>
                      ` : ""}
                    </div>
                  `
                    )
                    .join("")}
                </div>`}
          </section>
        </div>
      `;
    }

    // LOGGER VIEW
    const draft = ensureWorkoutDraft(dayData, selectedWorkoutKey);
    const totalSets = draft.exercises.reduce((sum, ex) => sum + ex.sets.length, 0);
    const completedSets = draft.exercises.reduce((sum, ex) => sum + ex.sets.filter((s) => s.done).length, 0);
    const liveVolume = draft.exercises.reduce((sum, ex) => {
      return sum + ex.sets.reduce((sSum, s) => {
        if (!s.done) return sSum;
        return sSum + (Number(s.weight) || 0) * (parseInt(String(s.reps), 10) || 0);
      }, 0);
    }, 0);

    return `
      <div class="stack-lg">
        ${subTabsHtml}

        <!-- SELETOR DUPLO: MODALIDADES LIVRES + PLANILHA SEMANAL -->
        <section class="panel stack-md">
          <div class="stack-sm">
            <span class="eyebrow">Modalidades livres · qualquer dia</span>
            <div class="chip-row chip-scroll">
              ${extraList
                .map(
                  (ew) => `
                <button class="choice-chip extra-chip ${selectedWorkoutKey === ew.id ? "active" : ""}"
                  data-action="select-workout-key" data-key="${ew.id}">
                  <span>${ew.shortLabel}</span>
                  <small>${ew.duration}</small>
                </button>
              `
                )
                .join("")}
            </div>
          </div>

          <div class="stack-sm" style="padding-top:10px; border-top:1px solid var(--border);">
            <span class="eyebrow">Planilha semanal</span>
            <div class="chip-row chip-scroll">
              ${dayOrder
                .map((d) => {
                  const w = DATA.workouts[d];
                  const k = "day-" + d;
                  return `
                    <button class="choice-chip ${selectedWorkoutKey === k ? "active" : ""}"
                      data-action="select-workout-key" data-key="${k}">
                      <span>${w.shortDay} · ${w.type === "Musculação" ? w.title.split("—")[0].trim() : w.title.split("—")[0].trim()}</span>
                      <small>${w.type}</small>
                    </button>
                  `;
                })
                .join("")}
            </div>
          </div>
        </section>

        <!-- FICHA ATIVA -->
        <section class="panel stack-md">
          <div class="panel-header" style="margin-bottom:0; flex-wrap:wrap;">
            <div style="flex:1; min-width:240px;">
              <span class="eyebrow">${plan.type.toUpperCase()} · REGISTRANDO EM ${formatDateBR(activeDate)}</span>
              ${draft.isCustom
                ? `<input type="text" id="customWorkoutTitleInput" value="${escapeHtml(draft.title)}" style="font-family:var(--font-display); font-size:18px; font-weight:700; margin-top:4px; max-width:420px;" />`
                : `<div class="panel-title">${escapeHtml(draft.title)}</div>`}
              <div class="panel-sub">${plan.focus}</div>
            </div>
            <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
              ${draft.simpleLog
                ? `<span class="tag tag-volt">REGISTRO DIRETO · ~${plan.defaultKcal || 650} KCAL</span>`
                : `
                  <span class="tag tag-volt">${completedSets}/${totalSets} SÉRIES</span>
                  ${liveVolume > 0 ? `<span class="tag">VOL: ${Math.round(liveVolume).toLocaleString("pt-BR")} KG</span>` : ""}
                  <button class="btn btn-outline btn-sm" data-action="add-custom-exercise">+ Exercício</button>
                `}
            </div>
          </div>

          ${draft.simpleLog
            ? `
              <div class="block-card stack-md">
                <div class="field">
                  <label>Intensidade Percebida da Aula / Sessão</label>
                  <div class="chip-row">
                    ${["Moderada", "Intensa", "No Limite"]
                      .map(
                        (lvl) => `
                      <button type="button" class="choice-chip ${(draft.intensity || "Intensa") === lvl ? "active" : ""}"
                        data-action="set-workout-intensity" data-val="${lvl}" style="padding:8px 16px;">
                        <span>${lvl}</span>
                      </button>
                    `
                      )
                      .join("")}
                  </div>
                </div>
                <div class="form-row">
                  <div class="field" style="max-width:170px;">
                    <label>Duração (min)</label>
                    <input type="number" id="workoutDurationInput" value="${draft.durationMin || 50}" min="5" max="240" />
                  </div>
                  <div class="field" style="max-width:190px;">
                    <label>Calorias (kcal)</label>
                    <input type="number" id="workoutKcalInput" value="${draft.kcalBurned || 650}" min="0" max="2500" />
                  </div>
                  <div class="field">
                    <label>Observações (professor, energia, sensação)</label>
                    <input type="text" id="workoutNotesInput" value="${escapeHtml(draft.notes || "")}" placeholder="Ex.: Aula puxada, ritmo alto no final..." />
                  </div>
                </div>
              </div>
              <div style="display:flex; gap:10px; justify-content:flex-end; flex-wrap:wrap;">
                <button class="btn btn-volt" data-action="save-workout-log">Salvar ${escapeHtml(draft.title)} em ${formatDateBR(activeDate)}</button>
              </div>
            `
            : `
              <div class="stack-md">
                ${draft.exercises
                  .map(
                    (ex, exIdx) => `
                  <div class="block-card">
                    <div class="block-head">
                      <div style="flex:1; min-width:200px;">
                        ${draft.isCustom
                          ? `<input type="text" value="${escapeHtml(ex.name)}" data-action="edit-ex-name" data-ex="${exIdx}" style="font-weight:700; max-width:340px;" />`
                          : `<div style="font-family:var(--font-display); font-weight:700; font-size:15px;">${exIdx + 1}. ${escapeHtml(ex.name)}</div>`}
                        <div class="panel-sub">Alvo: ${ex.rir}${ex.rest > 0 ? ` · Descanso: ${ex.rest}s` : ""}</div>
                      </div>
                      <div style="display:flex; gap:6px;">
                        ${ex.rest > 0 ? `<button class="btn btn-ghost btn-sm" data-action="start-rest" data-sec="${ex.rest}">Timer ${ex.rest}s</button>` : ""}
                        <button class="btn btn-outline btn-sm" data-action="add-set" data-ex="${exIdx}">+ Série</button>
                      </div>
                    </div>
                    <table class="sets-table">
                      <thead>
                        <tr>
                          <th style="width:58px">Série</th>
                          <th>Carga (kg)</th>
                          <th>Reps / Tempo</th>
                          <th style="width:68px">Feito</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${ex.sets
                          .map(
                            (s, sIdx) => `
                          <tr class="${s.done ? "set-row-done" : ""}">
                            <td style="font-family:var(--font-mono); color:var(--ink-2)">#${sIdx + 1}</td>
                            <td>
                              <input type="number" step="0.5" min="0" value="${s.weight}"
                                data-action="edit-set-weight" data-ex="${exIdx}" data-set="${sIdx}" />
                            </td>
                            <td>
                              <input type="text" value="${escapeHtml(s.reps)}"
                                data-action="edit-set-reps" data-ex="${exIdx}" data-set="${sIdx}" />
                            </td>
                            <td>
                              <input type="checkbox" class="set-check" ${s.done ? "checked" : ""}
                                data-action="toggle-set-done" data-ex="${exIdx}" data-set="${sIdx}" data-rest="${ex.rest}" />
                            </td>
                          </tr>
                        `
                          )
                          .join("")}
                      </tbody>
                    </table>
                  </div>
                `
                  )
                  .join("")}
              </div>

              <!-- FINALIZAR TREINO -->
              <div class="form-row">
                <div class="field" style="max-width:160px;">
                  <label>Duração real (min)</label>
                  <input type="number" id="workoutDurationInput" value="${draft.durationMin || 55}" min="5" max="240" />
                </div>
                <div class="field" style="max-width:180px;">
                  <label>Calorias Huawei (kcal)</label>
                  <input type="number" id="workoutKcalInput" value="${draft.kcalBurned || DATA.season2026.avgKcalPerSession}" min="0" max="2500" />
                </div>
                <div class="field">
                  <label>Observações (sensação, pump, carga nova)</label>
                  <input type="text" id="workoutNotesInput" value="${escapeHtml(draft.notes || "")}" placeholder="Ex.: Subi carga no supino inclinado..." />
                </div>
              </div>

              <div style="display:flex; gap:10px; justify-content:flex-end; flex-wrap:wrap;">
                <button class="btn btn-outline" data-action="reset-workout-draft">Limpar Marcações</button>
                <button class="btn btn-volt" data-action="save-workout-log">Salvar Treino em ${formatDateBR(activeDate)}</button>
              </div>
            `}
        </section>
      </div>
    `;
  }

  // ============================================================================
  // 3. DIETA & PROTEÍNA
  // ============================================================================
  function renderDiet() {
    const dayData = STORE.ensureDay(state, activeDate);
    const target = getNutritionTarget(activeDate);
    const macros = calcDayMacros(dayData);
    const remainingProt = Math.max(0, Math.round(target.protein - macros.protein));
    const remainingKcal = Math.round(target.kcal - macros.kcal);

    const pKcal = macros.protein * 4;
    const cKcal = macros.carbs * 4;
    const fKcal = macros.fat * 9;
    const sumMacroKcal = pKcal + cKcal + fKcal || 1;
    const pShare = Math.round((pKcal / sumMacroKcal) * 100);
    const cShare = Math.round((cKcal / sumMacroKcal) * 100);
    const fShare = Math.max(0, 100 - pShare - cShare);

    const allFoods = [...state.customFoods, ...DATA.foodPresets];
    const filteredFoods = allFoods.filter((f) =>
      f.name.toLowerCase().includes(foodSearch.toLowerCase()) ||
      (f.tag || "").toLowerCase().includes(foodSearch.toLowerCase())
    );

    const mealGroups = ["Café da Manhã", "Almoço", "Pré-Treino", "Pós-Treino", "Jantar", "Lanche"];

    return `
      <div class="stack-xl">
        <section class="panel stack-md">
          <div class="panel-header" style="margin-bottom:0; flex-wrap:wrap;">
            <div>
              <span class="eyebrow">BALANÇO DIÁRIO · ${formatDateBR(activeDate)}</span>
              <div class="panel-title">
                ${remainingProt > 0 ? `Faltam ${remainingProt}g de proteína` : `Meta proteica atingida`}
              </div>
              <div class="panel-sub">
                Saldo calórico: <strong>${remainingKcal >= 0 ? remainingKcal + " kcal restantes" : Math.abs(remainingKcal) + " kcal acima"}</strong>
              </div>
            </div>
            <div class="chip-row">
              <button class="btn btn-volt btn-sm" data-action="quick-shake">+ Shake AntiGravity (35,5g)</button>
              <button class="btn btn-outline btn-sm" data-action="add-water" data-ml="500">+500 ml Água</button>
              <button class="btn btn-ghost btn-sm" data-action="add-water" data-ml="250">+250 ml</button>
              <button class="btn btn-ghost btn-sm" data-action="add-water" data-ml="-250">-250 ml</button>
            </div>
          </div>

          ${macros.kcal > 0 ? `
            <div class="stack-sm">
              <div class="kpi-foot">
                <span>DISTRIBUIÇÃO CALÓRICA</span>
                <span>P ${pShare}% · C ${cShare}% · G ${fShare}%</span>
              </div>
              <div class="macro-bar">
                <div style="width:${pShare}%; background:var(--volt);"></div>
                <div style="width:${cShare}%; background:var(--ink);"></div>
                <div style="width:${fShare}%; background:var(--ink-3);"></div>
              </div>
            </div>
          ` : ""}

          <div class="grid-4">
            <div class="block-card stack-sm">
              <div class="kpi-foot"><span>PROTEÍNA</span><strong>${Math.round(macros.protein)} / ${target.protein}g</strong></div>
              <div class="track"><div class="track-fill" style="width:${Math.min(100, (macros.protein / target.protein) * 100)}%"></div></div>
            </div>
            <div class="block-card stack-sm">
              <div class="kpi-foot"><span>CALORIAS</span><strong>${Math.round(macros.kcal)} / ${target.kcal}</strong></div>
              <div class="track"><div class="track-fill track-fill-ink" style="width:${Math.min(100, (macros.kcal / target.kcal) * 100)}%"></div></div>
            </div>
            <div class="block-card stack-sm">
              <div class="kpi-foot"><span>CARBO / GORD</span><strong>${Math.round(macros.carbs)}g · ${Math.round(macros.fat)}g</strong></div>
              <div class="track"><div class="track-fill track-fill-ink" style="width:${Math.min(100, (macros.carbs / target.carbs) * 100)}%"></div></div>
            </div>
            <div class="block-card stack-sm">
              <div class="kpi-foot"><span>ÁGUA</span><strong>${(dayData.waterMl / 1000).toFixed(2)} / ${(target.waterMl / 1000).toFixed(1)}L</strong></div>
              <div class="track"><div class="track-fill" style="width:${Math.min(100, (dayData.waterMl / target.waterMl) * 100)}%"></div></div>
            </div>
          </div>
        </section>

        <div class="grid-2">
          <section class="panel stack-md">
            <div class="panel-header" style="margin-bottom:0;">
              <div>
                <span class="eyebrow">BANCO RÁPIDO</span>
                <div class="panel-title">Adição em 1 Clique</div>
              </div>
              <span class="tag">${filteredFoods.length} ITENS</span>
            </div>
            <div class="form-row">
              <div class="field">
                <label>Buscar</label>
                <input type="text" id="foodSearchInput" value="${escapeHtml(foodSearch)}" placeholder="frango, ovo, shake, arroz..." />
              </div>
              <div class="field" style="max-width:140px;">
                <label>Refeição</label>
                <select id="foodMealSelect">
                  ${mealGroups.map((mg) => `<option value="${mg}" ${foodMealTarget === mg ? "selected" : ""}>${mg}</option>`).join("")}
                </select>
              </div>
              <div class="field" style="max-width:85px;">
                <label>Porção</label>
                <select id="foodPortionSelect">
                  ${[0.5, 1, 1.5, 2].map((p) => `<option value="${p}" ${foodPortion === p ? "selected" : ""}>${p}x</option>`).join("")}
                </select>
              </div>
            </div>

            <div class="preset-grid">
              ${filteredFoods
                .map(
                  (f) => `
                <div class="preset-item ${f.id === "shake-ag" ? "featured" : ""}">
                  <div>
                    <div style="font-weight:600; font-size:12.5px; margin-bottom:4px;">${escapeHtml(f.name)}</div>
                    <div class="preset-macros">
                      ${Math.round(f.kcal * foodPortion)} kcal · <strong>${(f.protein * foodPortion).toFixed(1)}g P</strong> · ${(f.carbs * foodPortion).toFixed(0)}g C · ${(f.fat * foodPortion).toFixed(1)}g G
                    </div>
                  </div>
                  <button class="btn ${f.id === "shake-ag" ? "btn-volt" : "btn-outline"} btn-sm" data-action="add-preset-food" data-id="${f.id}">+ Adicionar</button>
                </div>
              `
                )
                .join("")}
            </div>
          </section>

          <div class="stack-md">
            <section class="panel stack-md">
              <div class="panel-title">Alimento Personalizado</div>
              <form id="customFoodForm" class="stack-sm">
                <div class="form-row">
                  <div class="field"><label>Nome</label><input type="text" name="name" required placeholder="Ex.: Omelete 3 ovos + queijo" /></div>
                  <div class="field" style="max-width:145px;">
                    <label>Refeição</label>
                    <select name="meal">${mealGroups.map((mg) => `<option value="${mg}">${mg}</option>`).join("")}</select>
                  </div>
                </div>
                <div class="form-row">
                  <div class="field"><label>Kcal</label><input type="number" name="kcal" required min="0" placeholder="320" /></div>
                  <div class="field"><label>Proteína (g)</label><input type="number" name="protein" required min="0" step="0.5" placeholder="28" /></div>
                  <div class="field"><label>Carbo (g)</label><input type="number" name="carbs" min="0" step="0.5" value="0" /></div>
                  <div class="field"><label>Gordura (g)</label><input type="number" name="fat" min="0" step="0.5" value="0" /></div>
                </div>
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-top:4px;">
                  <label style="display:flex; align-items:center; gap:7px; font-size:12px; color:var(--ink-2); cursor:pointer;">
                    <input type="checkbox" name="savePreset" /> Salvar na Adição Rápida
                  </label>
                  <button type="submit" class="btn btn-volt btn-sm">+ Registrar</button>
                </div>
              </form>
            </section>

            <section class="panel stack-sm">
              <div class="panel-title">Diário Alimentar (${dayData.meals.length})</div>
              ${dayData.meals.length === 0
                ? `<p class="panel-sub">Nenhum alimento registrado em ${formatDateBR(activeDate)}.</p>`
                : dayData.meals
                    .map(
                      (m) => `
                  <div class="meal-log-row">
                    <div>
                      <div style="display:flex; align-items:center; gap:7px; flex-wrap:wrap;">
                        <span class="tag">${escapeHtml(m.meal)}</span>
                        <strong style="font-size:13px;">${escapeHtml(m.name)}</strong>
                      </div>
                      <div class="preset-macros" style="margin-top:3px;">
                        ${Math.round(m.kcal)} kcal · <strong>${Number(m.protein).toFixed(1)}g P</strong> · ${Math.round(m.carbs)}g C · ${Number(m.fat).toFixed(1)}g G
                      </div>
                    </div>
                    <button class="btn-danger" data-action="delete-meal" data-id="${m.id}">✕</button>
                  </div>
                `
                    )
                    .join("")}
            </section>
          </div>
        </div>
      </div>
    `;
  }

  // ============================================================================
  // 4. PROTOCOLO & SONO
  // ============================================================================
  function renderProtocol() {
    const dayData = STORE.ensureDay(state, activeDate);
    const bpStatus = classifyBP(dayData.bpSys, dayData.bpDia);

    return `
      <div class="stack-xl">
        <div class="grid-2">
          ${(UI().protocolNotices || []).map((n, i) => `<div class="notice ${i % 2 ? "notice-signal" : ""}">${n}</div>`).join("")}
        </div>

        <section class="panel stack-md">
          <div class="panel-header" style="margin-bottom:0;">
            <div>
              <span class="eyebrow">ROTINA FARMACOLÓGICA & SUPLEMENTAÇÃO</span>
              <div class="panel-title">Cronograma de ${formatDateBR(activeDate)}</div>
            </div>
            <span class="tag">CORTE CAFEÍNA 14:00</span>
          </div>

          <div class="stack-sm">
            ${DATA.protocolSchedule
              .map((item) => {
                const checked = !!dayData.protocolDone[item.id];
                return `
                  <label class="protocol-item ${checked ? "done" : ""}" style="cursor:pointer;">
                    <input type="checkbox" class="set-check" data-action="toggle-protocol" data-id="${item.id}" ${checked ? "checked" : ""} />
                    <div class="protocol-time">${item.time}</div>
                    <div style="flex:1;">
                      <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:2px;">
                        <strong style="font-size:13.5px;">${item.title}</strong>
                        <span class="tag ${item.sleepImpact === "warn" ? "tag-warn" : ""}">${item.category}</span>
                      </div>
                      <div class="panel-sub">${item.note}</div>
                    </div>
                  </label>
                `;
              })
              .join("")}
          </div>
        </section>

        <div class="grid-2">
          <section class="panel stack-md">
            <div class="panel-header" style="margin-bottom:0;">
              <div class="panel-title">Sono & Pressão Arterial</div>
              ${bpStatus ? `<span class="tag ${bpStatus.cls}">${bpStatus.label}</span>` : ""}
            </div>
            <div class="form-row">
              <div class="field"><label>Horas dormidas</label><input type="number" step="0.5" min="0" max="14" id="sleepHoursInput" value="${dayData.sleepHours || ""}" placeholder="7.5" /></div>
              <div class="field"><label>PA Sistólica</label><input type="number" id="bpSysInput" value="${dayData.bpSys || ""}" placeholder="120" /></div>
              <div class="field"><label>PA Diastólica</label><input type="number" id="bpDiaInput" value="${dayData.bpDia || ""}" placeholder="80" /></div>
            </div>
            <div class="field">
              <label>Qualidade do Sono (1 a 5)</label>
              <div class="star-row">
                ${[1, 2, 3, 4, 5]
                  .map((n) => `<button type="button" class="star-btn ${dayData.sleepQuality >= n ? "active" : ""}" data-action="set-sleep-quality" data-val="${n}">★</button>`)
                  .join("")}
              </div>
            </div>
            <button class="btn btn-volt btn-sm" data-action="save-sleep-bp" style="align-self:flex-start;">Salvar Sono & PA</button>
          </section>

          <section class="panel stack-md">
            <div class="panel-title">Protocolo Semanal (Injetáveis)</div>
            ${DATA.weeklyInjectables
              .map((inj) => {
                const last = state.injectablesLog.filter((l) => l.injId === inj.id).slice(-1)[0];
                const diff = last ? daysBetween(last.date, activeDate) : null;
                return `
                  <div class="block-card stack-sm">
                    <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
                      <strong>${inj.name}</strong>
                      <button class="btn btn-outline btn-sm" data-action="log-injectable" data-id="${inj.id}">Registrar Hoje</button>
                    </div>
                    <div class="panel-sub">${inj.suggestedDay} — ${inj.note}</div>
                    <div style="display:flex; gap:8px; align-items:center;">
                      <span class="preset-macros">Última: ${last ? formatDateBR(last.date) : "Não registrada"}</span>
                      ${diff !== null && diff >= 0 ? `<span class="tag">há ${diff} dia(s)</span>` : ""}
                    </div>
                  </div>
                `;
              })
              .join("")}
          </section>
        </div>
      </div>
    `;
  }

  // ============================================================================
  // 5. BIOIMPEDÂNCIA & CORPO
  // ============================================================================
  function renderBodyRightColumn() {
    const bio = DATA.bioimpedance;
    const meas = state.measurements || {};
    const activeMeta = SEGMENT_MAP[selectedBodySegment];
    let detailHtml = "";

    if (activeMeta) {
      const seg = bio.segmental[activeMeta.idx];
      const ratio = seg.fatKg > 0 ? (seg.muscleKg / seg.fatKg).toFixed(1) : "—";
      detailHtml = `
        <div class="segment-detail-card ${seg.primaryTarget ? "coral" : ""} stack-md">
          <div class="panel-header" style="margin-bottom:0; align-items:center;">
            <div>
              <span class="eyebrow">INSPEÇÃO SEGMENTAR 3D</span>
              <div class="panel-title">${seg.region}</div>
            </div>
            <button type="button" class="btn btn-outline btn-sm" data-action="select-body-segment" data-seg="overview">← Visão Geral</button>
          </div>

          <div class="grid-3">
            <div>
              <span class="eyebrow">MASSA MAGRA</span>
              <div class="kpi-num" style="font-size:26px; color:var(--accent)">${seg.muscleKg} kg</div>
              <div class="panel-sub">${seg.musclePct}% da ref.</div>
            </div>
            <div>
              <span class="eyebrow">GORDURA</span>
              <div class="kpi-num" style="font-size:26px; color:${seg.primaryTarget ? "var(--coral)" : "var(--ink)"}">${seg.fatKg} kg</div>
              <div class="panel-sub">${seg.fatPct}% da ref.</div>
            </div>
            <div>
              <span class="eyebrow">RAZÃO M / G</span>
              <div class="kpi-num" style="font-size:26px;">${ratio}×</div>
              <div class="panel-sub">${seg.primaryTarget ? "Meta: " + (UI().trunkGoal || "—") : "Perfil excelente"}</div>
            </div>
          </div>

          <form id="segmentMeasureForm" class="stack-sm" style="padding-top:14px; border-top:1px solid var(--border);">
            <span class="eyebrow">MEDIDAS REAIS (FITA MÉTRICA · SALVO NO DB LOCAL)</span>
            <div class="form-row">
              ${activeMeta.fields
                .map(
                  (f) => `
                <div class="field">
                  <label>${f.label}</label>
                  <input type="number" step="0.1" min="0" name="${f.key}" value="${escapeHtml(meas[f.key] || "")}" placeholder="${f.ph}" />
                </div>
              `
                )
                .join("")}
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; margin-top:4px; flex-wrap:wrap;">
              <span class="preset-macros">${meas.updatedAt ? `Última atualização: ${formatDateBR(meas.updatedAt)}` : "Preencha em cm para acompanhar evolução"}</span>
              <button type="submit" class="btn btn-volt btn-sm">Salvar Medidas</button>
            </div>
          </form>
        </div>
      `;
    }

    return `
      ${detailHtml}
      <div class="segment-list">
        ${bio.segmental
          .map((seg, idx) => {
            const key = SEGMENT_KEYS[idx];
            const isSel = selectedBodySegment === key;
            const meta = SEGMENT_MAP[key];
            const savedCm = meta.fields
              .map((f) => (meas[f.key] ? `${f.label.split(" ")[0]}: ${meas[f.key]}cm` : ""))
              .filter(Boolean)
              .join(" · ");
            return `
              <div class="segment-row segment-row-interactive ${seg.primaryTarget ? "segment-row-target" : ""} ${isSel ? "segment-row-selected" : ""}"
                data-action="select-body-segment" data-seg="${key}">
                <div class="segment-row-head">
                  <div>
                    <span class="segment-name">${seg.region}</span>
                    ${savedCm ? `<span class="preset-macros" style="margin-left:10px; color:var(--accent)">${savedCm}</span>` : ""}
                  </div>
                  ${seg.primaryTarget
                    ? `<span class="tag tag-signal">ALVO PRIMÁRIO · ZOOM</span>`
                    : `<span class="tag tag-volt">${seg.musclePct}% · ZOOM</span>`}
                </div>
                <div class="segment-metrics-grid">
                  <div class="stack-sm">
                    <div class="kpi-foot"><span>Massa Muscular</span><strong>${seg.muscleKg} kg (${seg.musclePct}%)</strong></div>
                    <div class="track"><div class="track-fill" style="width:${Math.min(100, seg.musclePct / 1.4)}%"></div></div>
                  </div>
                  <div class="stack-sm">
                    <div class="kpi-foot"><span>Gordura Segmentar</span><strong style="${seg.primaryTarget ? "color:var(--coral)" : ""}">${seg.fatKg} kg (${seg.fatPct}%)</strong></div>
                    <div class="track"><div class="track-fill ${seg.primaryTarget ? "track-fill-signal" : "track-fill-ink"}" style="width:${Math.min(100, seg.fatPct / 2)}%"></div></div>
                  </div>
                </div>
              </div>
            `;
          })
          .join("")}
      </div>
    `;
  }

  function animateBodyCameraInPlace(nextKey) {
    selectedBodySegment = nextKey || "overview";
    const stage = document.getElementById("body3dStage");
    const rightCol = document.getElementById("bodyRightColumn");

    if (!stage || !rightCol) {
      render();
      return;
    }

    let label = "3D INTERATIVO · ARRASTE 360°";
    if (window.AG_BODY3D) {
      const preset = window.AG_BODY3D.focusSegment(selectedBodySegment);
      if (preset && preset.label) label = preset.label;
    }

    const topBar = stage.querySelector(".stage-top-bar");
    if (topBar) {
      topBar.innerHTML = `
        <span class="tag" id="stageCamLabel" style="background:rgba(14,17,21,0.82); backdrop-filter:blur(10px);">${label}</span>
        ${selectedBodySegment !== "overview"
          ? `<button type="button" class="cam-btn active" data-action="select-body-segment" data-seg="overview">← Visão Geral</button>`
          : ``}
      `;
    }

    stage.querySelectorAll(".stage-cam-bar .cam-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.seg === selectedBodySegment);
    });

    rightCol.innerHTML = renderBodyRightColumn();
  }

  function renderBody() {
    const bio = DATA.bioimpedance;
    const latest = state.biometrics[state.biometrics.length - 1] || {};

    return `
      <div class="stack-xl">
        <div class="grid-2">
          <section class="panel stack-md">
            <div class="panel-header" style="margin-bottom:0;">
              <div>
                <span class="eyebrow">EVOLUÇÃO</span>
                <div class="panel-title">Curva de Peso${UI().weightGoal ? " (Meta " + UI().weightGoal + ")" : ""}</div>
              </div>
              ${UI().bmrTag ? `<span class="tag">${UI().bmrTag}</span>` : ""}
            </div>
            ${CHARTS.evolutionChart(state.biometrics)}
          </section>

          <section class="panel stack-md">
            <div class="panel-title">Nova Pesagem / Bioimpedância</div>
            <form id="biometricsForm" class="stack-sm">
              <div class="form-row">
                <div class="field"><label>Peso (kg) *</label><input type="number" step="0.1" name="weight" required placeholder="${latest.weight || ""}" /></div>
                <div class="field"><label>Gordura Tronco (kg)</label><input type="number" step="0.1" name="trunkFat" placeholder="${latest.trunkFat || ""}" /></div>
                <div class="field"><label>Massa Muscular (kg)</label><input type="number" step="0.1" name="muscle" placeholder="${latest.muscle || ""}" /></div>
              </div>
              <div class="field"><label>Observação</label><input type="text" name="note" placeholder="Pesagem matinal em jejum" /></div>
              <button type="submit" class="btn btn-volt btn-sm" style="align-self:flex-start;">Salvar em ${formatDateBR(activeDate)}</button>
            </form>
          </section>
        </div>

        <section class="panel stack-md">
          <div class="panel-header" style="margin-bottom:0; flex-wrap:wrap;">
            <div>
              <span class="eyebrow">RELAXFIT · ${bio.date} · INTERATIVO 3D</span>
              <div class="panel-title">Análise Segmentar & Medidas</div>
              <div class="panel-sub">Clique em qualquer região do corpo ou na lista para girar de lado, dar zoom e registrar medidas (cm)</div>
            </div>
            ${UI().trunkTargetTag ? `<span class="tag tag-signal">${UI().trunkTargetTag}</span>` : ""}
          </div>

          <div class="body-split">
            <div>
              ${CHARTS.segmentalBodyMap(bio.segmental, selectedBodySegment, state.measurements || {})}
            </div>
            <div id="bodyRightColumn">
              ${renderBodyRightColumn()}
            </div>
          </div>
        </section>

        <section class="panel stack-md" style="overflow-x:auto;">
          <div class="panel-title">Metas Trimestrais (${DATA.profile.quarterLabel})</div>
          <table class="data-table">
            <thead>
              <tr><th>Métrica</th><th>${UI().baselineLabel || "Baseline"}</th><th>Meta</th><th>Estratégia</th></tr>
            </thead>
            <tbody>
              ${DATA.goals
                .map(
                  (g) => `
                <tr>
                  <td><strong>${g.label}</strong></td>
                  <td style="font-family:var(--font-mono)">${g.baseline} ${g.unit}</td>
                  <td style="font-family:var(--font-mono); font-weight:700">${g.targetText}</td>
                  <td style="color:var(--ink-2)">${g.strategy}</td>
                </tr>
              `
                )
                .join("")}
            </tbody>
          </table>
        </section>
      </div>
    `;
  }

  // ============================================================================
  // 6. EXAMES & MÉDICA
  // ============================================================================
  function renderMedical() {
    const doneCount = DATA.medicalChecklist.filter((m) => state.medicalDone[m.id]).length;
    const totalCount = DATA.medicalChecklist.length;
    const pct = Math.round((doneCount / totalCount) * 100);

    return `
      <div class="stack-xl">
        <section class="panel stack-md">
          <div class="panel-header" style="margin-bottom:0; flex-wrap:wrap;">
            <div>
              <span class="eyebrow">ALINHAMENTO CLÍNICO</span>
              <div class="panel-title">${DATA.profile.doctor}</div>
            </div>
            <span class="tag tag-volt">${doneCount}/${totalCount} RESOLVIDOS (${pct}%)</span>
          </div>
          <div class="track"><div class="track-fill" style="width:${pct}%"></div></div>
          <div class="stack-sm">
            ${DATA.medicalChecklist
              .map((item) => {
                const checked = !!state.medicalDone[item.id];
                return `
                  <label class="protocol-item ${checked ? "done" : ""}" style="cursor:pointer;">
                    <input type="checkbox" class="set-check" data-action="toggle-medical" data-id="${item.id}" ${checked ? "checked" : ""} />
                    <div>
                      <div style="font-weight:700; font-size:13.5px;">${item.title}</div>
                      <div class="panel-sub">${item.desc}</div>
                    </div>
                  </label>
                `;
              })
              .join("")}
          </div>
        </section>

        <div class="grid-3">
          ${DATA.exams
            .map(
              (group) => `
            <section class="panel stack-sm">
              <div class="panel-header" style="margin-bottom:6px;">
                <div>
                  <span class="eyebrow">${group.date.toUpperCase()}</span>
                  <div class="panel-title" style="font-size:15px;">${group.category}</div>
                </div>
                <span class="tag ${/aten|ajust|acompanh|alert/i.test(group.status) ? "tag-warn" : "tag-ok"}">${group.status}</span>
              </div>
              ${group.items
                .map(
                  (it) => `
                <div class="block-card" style="padding:10px 12px;">
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                    <strong style="font-size:12.5px;">${it.name}</strong>
                    <span class="tag ${it.badge === "ok" ? "tag-ok" : "tag-warn"}">${it.badge === "ok" ? "OK" : "ACOMPANHAR"}</span>
                  </div>
                  <div class="panel-sub" style="margin-top:3px;">${it.value}</div>
                </div>
              `
                )
                .join("")}
            </section>
          `
            )
            .join("")}
        </div>
      </div>
    `;
  }

  // ============================================================================
  // RENDER MASTER + EVENTOS
  // ============================================================================
  function render() {
    updateHeader();
    if (activeTab !== "body" && window.AG_BODY3D) {
      window.AG_BODY3D.destroy();
    }
    const container = document.getElementById("appContent");
    if (activeTab === "dashboard") container.innerHTML = renderDashboard();
    else if (activeTab === "workouts") container.innerHTML = renderWorkouts();
    else if (activeTab === "diet") container.innerHTML = renderDiet();
    else if (activeTab === "protocol") container.innerHTML = renderProtocol();
    else if (activeTab === "body") {
      container.innerHTML = renderBody();
      const mountEl = document.getElementById("body3dCanvasMount");
      if (mountEl && window.AG_BODY3D) {
        window.AG_BODY3D.mount(mountEl, selectedBodySegment, (seg) => {
          animateBodyCameraInPlace(seg);
        });
      }
    } else if (activeTab === "medical") container.innerHTML = renderMedical();
  }

  document.getElementById("appContent").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn) return;
    const action = btn.dataset.action;
    const dayData = STORE.ensureDay(state, activeDate);

    if (action === "go-tab") {
      activeTab = btn.dataset.tab;
      render();
    } else if (action === "go-today-workout") {
      selectedWorkoutKey = "day-" + getDayOfWeek(activeDate);
      workoutSubTab = "logger";
      activeTab = "workouts";
      render();
    } else if (action === "go-extra-workout") {
      selectedWorkoutKey = btn.dataset.key;
      workoutSubTab = "logger";
      activeTab = "workouts";
      render();
    } else if (action === "workout-subtab") {
      workoutSubTab = btn.dataset.sub;
      render();
    } else if (action === "select-workout-key") {
      selectedWorkoutKey = btn.dataset.key;
      render();
    } else if (action === "set-workout-intensity") {
      const draft = ensureWorkoutDraft(dayData, selectedWorkoutKey);
      draft.intensity = btn.dataset.val;
      persist();
      render();
    } else if (action === "set-date-yesterday") {
      activeDate = shiftDate(STORE.todayISO(), -1);
      render();
      showToast(`Data alterada para ontem (${formatDateBR(activeDate)})`);
    } else if (action === "add-custom-exercise") {
      const draft = ensureWorkoutDraft(dayData, selectedWorkoutKey);
      const n = draft.exercises.length + 1;
      draft.exercises.push({
        id: "cust-" + Date.now(),
        name: `Exercício / Bloco ${n}`,
        rest: 60,
        rir: "Livre",
        sets: [{ weight: 0, reps: "10–12", done: false }]
      });
      draft.isCustom = true;
      persist();
      render();
    } else if (action === "start-rest") {
      startRestTimer(Number(btn.dataset.sec));
    } else if (action === "add-set") {
      const draft = ensureWorkoutDraft(dayData, selectedWorkoutKey);
      const ex = draft.exercises[Number(btn.dataset.ex)];
      const last = ex.sets[ex.sets.length - 1] || { weight: 0, reps: "10" };
      ex.sets.push({ weight: last.weight, reps: last.reps, done: false });
      persist();
      render();
    } else if (action === "reset-workout-draft") {
      dayData.workoutDraft = null;
      persist();
      render();
      showToast("Marcações limpas.");
    } else if (action === "save-workout-log") {
      const draft = ensureWorkoutDraft(dayData, selectedWorkoutKey);
      const titleInput = document.getElementById("customWorkoutTitleInput");
      const durInput = document.getElementById("workoutDurationInput");
      const kcalInput = document.getElementById("workoutKcalInput");
      const notesInput = document.getElementById("workoutNotesInput");
      if (titleInput && titleInput.value.trim()) draft.title = titleInput.value.trim();
      draft.durationMin = Number(durInput ? durInput.value : 55) || 55;
      draft.kcalBurned = Number(kcalInput ? kcalInput.value : DATA.season2026.avgKcalPerSession) || DATA.season2026.avgKcalPerSession;
      draft.notes = notesInput ? notesInput.value.trim() : "";

      let totalVol = 0;
      draft.exercises.forEach((ex) => {
        ex.sets.forEach((s) => {
          if (s.done) {
            const repsNum = parseInt(String(s.reps), 10) || 0;
            const wNum = Number(s.weight) || 0;
            totalVol += wNum * repsNum;
            if (wNum > 0) state.lastWeights[ex.id] = wNum;
          }
        });
      });

      state.workoutHistory.push({
        id: "w-" + Date.now(),
        date: activeDate,
        dayOfWeek: getDayOfWeek(activeDate),
        workoutKey: draft.workoutKey,
        title: draft.title,
        type: draft.type,
        durationMin: draft.durationMin,
        kcalBurned: draft.kcalBurned,
        intensity: draft.simpleLog ? (draft.intensity || "Intensa") : null,
        notes: draft.notes,
        totalVolumeKg: totalVol,
        exercises: JSON.parse(JSON.stringify(draft.exercises))
      });
      dayData.workoutDraft = null;
      persist();
      workoutSubTab = "history";
      render();
      showToast(`Treino salvo em ${formatDateBR(activeDate)}!`);
    } else if (action === "delete-workout-log") {
      state.workoutHistory = state.workoutHistory.filter((w) => w.id !== btn.dataset.id);
      persist();
      render();
      showToast("Registro removido.");
    } else if (action === "quick-shake") {
      const shake = DATA.foodPresets.find((f) => f.id === "shake-ag");
      dayData.meals.push({
        id: "m-" + Date.now(),
        name: shake.name,
        meal: "Pós-Treino",
        kcal: shake.kcal,
        protein: shake.protein,
        carbs: shake.carbs,
        fat: shake.fat
      });
      persist();
      render();
      showToast("Shake AntiGravity (+35,5g proteína) adicionado!");
    } else if (action === "add-water") {
      const delta = Number(btn.dataset.ml) || 0;
      dayData.waterMl = Math.max(0, (dayData.waterMl || 0) + delta);
      persist();
      render();
      showToast(`Água: ${(dayData.waterMl / 1000).toFixed(2)} L`);
    } else if (action === "add-preset-food") {
      const allFoods = [...state.customFoods, ...DATA.foodPresets];
      const f = allFoods.find((item) => item.id === btn.dataset.id);
      if (!f) return;
      dayData.meals.push({
        id: "m-" + Date.now(),
        name: foodPortion !== 1 ? `${f.name} (${foodPortion}x)` : f.name,
        meal: foodMealTarget,
        kcal: f.kcal * foodPortion,
        protein: f.protein * foodPortion,
        carbs: f.carbs * foodPortion,
        fat: f.fat * foodPortion
      });
      persist();
      render();
      showToast(`${f.name} adicionado!`);
    } else if (action === "delete-meal") {
      dayData.meals = dayData.meals.filter((m) => m.id !== btn.dataset.id);
      persist();
      render();
    } else if (action === "set-sleep-quality") {
      dayData.sleepQuality = Number(btn.dataset.val);
      persist();
      render();
    } else if (action === "save-sleep-bp") {
      dayData.sleepHours = document.getElementById("sleepHoursInput").value;
      dayData.bpSys = document.getElementById("bpSysInput").value;
      dayData.bpDia = document.getElementById("bpDiaInput").value;
      persist();
      render();
      showToast("Sono & Pressão salvos!");
    } else if (action === "select-body-segment") {
      animateBodyCameraInPlace(btn.dataset.seg || "overview");
    } else if (action === "log-injectable") {
      state.injectablesLog.push({ id: "inj-" + Date.now(), injId: btn.dataset.id, date: activeDate });
      persist();
      render();
      showToast("Aplicação registrada!");
    }
  });

  document.getElementById("appContent").addEventListener("change", (e) => {
    const el = e.target;
    const dayData = STORE.ensureDay(state, activeDate);
    const action = el.dataset.action;

    if (el.id === "historyFilterSelect") { historyFilter = el.value; render(); return; }
    if (el.id === "foodMealSelect") { foodMealTarget = el.value; return; }
    if (el.id === "foodPortionSelect") { foodPortion = Number(el.value) || 1; render(); return; }

    if (action === "toggle-checkpoint") {
      state.checkpointsDone[el.dataset.id] = el.checked;
      persist();
      render();
    } else if (action === "toggle-protocol") {
      dayData.protocolDone[el.dataset.id] = el.checked;
      persist();
      render();
    } else if (action === "toggle-medical") {
      state.medicalDone[el.dataset.id] = el.checked;
      persist();
      render();
    } else if (action === "edit-ex-name") {
      const draft = ensureWorkoutDraft(dayData, selectedWorkoutKey);
      draft.exercises[Number(el.dataset.ex)].name = el.value;
      persist();
    } else if (action === "edit-set-weight") {
      const draft = ensureWorkoutDraft(dayData, selectedWorkoutKey);
      draft.exercises[Number(el.dataset.ex)].sets[Number(el.dataset.set)].weight = Number(el.value) || 0;
      persist();
      render();
    } else if (action === "edit-set-reps") {
      const draft = ensureWorkoutDraft(dayData, selectedWorkoutKey);
      draft.exercises[Number(el.dataset.ex)].sets[Number(el.dataset.set)].reps = el.value;
      persist();
      render();
    } else if (action === "toggle-set-done") {
      const draft = ensureWorkoutDraft(dayData, selectedWorkoutKey);
      draft.exercises[Number(el.dataset.ex)].sets[Number(el.dataset.set)].done = el.checked;
      persist();
      const restSec = Number(el.dataset.rest) || 0;
      if (el.checked && restSec > 0) startRestTimer(restSec);
      render();
    }
  });

  document.getElementById("appContent").addEventListener("input", (e) => {
    if (e.target.id === "foodSearchInput") {
      foodSearch = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const inputAgain = document.getElementById("foodSearchInput");
      if (inputAgain) { inputAgain.focus(); inputAgain.setSelectionRange(pos, pos); }
    }
  });

  document.getElementById("appContent").addEventListener("submit", (e) => {
    e.preventDefault();
    const form = e.target;
    const dayData = STORE.ensureDay(state, activeDate);

    if (form.id === "customFoodForm") {
      const fd = new FormData(form);
      const item = {
        id: "m-" + Date.now(),
        name: String(fd.get("name")).trim(),
        meal: String(fd.get("meal")),
        kcal: Number(fd.get("kcal")) || 0,
        protein: Number(fd.get("protein")) || 0,
        carbs: Number(fd.get("carbs")) || 0,
        fat: Number(fd.get("fat")) || 0
      };
      dayData.meals.push(item);
      if (fd.get("savePreset")) {
        state.customFoods.unshift({ ...item, id: "cf-" + Date.now(), tag: "Meu Alimento" });
      }
      persist();
      render();
      showToast(`${item.name} registrado!`);
    } else if (form.id === "segmentMeasureForm") {
      const fd = new FormData(form);
      if (!state.measurements) state.measurements = {};
      for (const [k, v] of fd.entries()) {
        state.measurements[k] = String(v || "").trim();
      }
      state.measurements.updatedAt = activeDate;
      persist();
      const rightCol = document.getElementById("bodyRightColumn");
      if (rightCol) rightCol.innerHTML = renderBodyRightColumn();
      showToast("Medidas (cm) salvas em db/antigravity_db.json!");
    } else if (form.id === "biometricsForm") {
      const fd = new FormData(form);
      const w = Number(fd.get("weight"));
      state.biometrics.push({
        id: "bio-" + Date.now(),
        date: activeDate,
        weight: w,
        trunkFat: fd.get("trunkFat") ? Number(fd.get("trunkFat")) : null,
        muscle: fd.get("muscle") ? Number(fd.get("muscle")) : null,
        note: String(fd.get("note") || "").trim()
      });
      persist();
      render();
      showToast(`Pesagem (${w.toFixed(1)} kg) salva!`);
    }
  });

  // Top Nav
  document.getElementById("navMenu").addEventListener("click", (e) => {
    const btn = e.target.closest(".nav-item");
    if (!btn) return;
    activeTab = btn.dataset.tab;
    render();
  });

  // Theme Toggle
  document.getElementById("btnThemeToggle").addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme") || "dark";
    const next = cur === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("kh_theme", next);
    showToast(next === "dark" ? "Tema escuro ativado" : "Tema claro ativado");
  });

  // Date Controls
  document.getElementById("btnPrevDay").addEventListener("click", () => {
    activeDate = shiftDate(activeDate, -1);
    render();
  });
  document.getElementById("btnNextDay").addEventListener("click", () => {
    activeDate = shiftDate(activeDate, 1);
    render();
  });
  document.getElementById("btnToday").addEventListener("click", () => {
    activeDate = STORE.todayISO();
    render();
  });
  document.getElementById("activeDateInput").addEventListener("change", (e) => {
    if (e.target.value) { activeDate = e.target.value; render(); }
  });

  // Rest Timer
  document.getElementById("restTimerBar").addEventListener("click", (e) => {
    const addBtn = e.target.closest("[data-add]");
    if (addBtn) {
      restSeconds = Math.max(5, restSeconds + Number(addBtn.dataset.add));
      updateTimerDisplay();
    }
  });
  document.getElementById("btnStopTimer").addEventListener("click", stopRestTimer);

  // Backup Export / Import
  document.getElementById("btnExportBackup").addEventListener("click", () => {
    STORE.exportJSON(state);
    showToast("Backup JSON exportado!");
  });
  document.getElementById("inputImportBackup").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    STORE.importJSON(file, (err, imported) => {
      if (err) { showToast("Erro: " + err.message); return; }
      state = imported;
      render();
      showToast("Backup restaurado!");
    });
    e.target.value = "";
  });

  // ==========================================================================
  // LOGIN + CARGA DA NUVEM
  // ==========================================================================
  const gate = document.getElementById("authGate");
  const authForm = document.getElementById("authForm");
  const authMsg = document.getElementById("authMsg");
  let authMode = "signin";

  function showGate(mode) {
    document.body.classList.add("is-locked");
    gate.hidden = false;
    gate.dataset.mode = mode; // "loading" | "login"
  }
  function hideGate() {
    document.body.classList.remove("is-locked");
    gate.hidden = true;
  }
  function setAuthMsg(text, kind) {
    authMsg.textContent = text || "";
    authMsg.dataset.kind = kind || "";
  }

  async function loadAndStart() {
    showGate("loading");
    let row = null;
    try {
      row = await CLOUD.fetchDoc();
    } catch (err) {
      console.error(err);
      const cached = STORE.loadCache();
      if (cached) {
        state = cached;
        hideGate();
        render();
        updateSyncBadge("offline");
        return;
      }
      showGate("login");
      setAuthMsg("Não consegui falar com a nuvem. Confira a internet e tente de novo.", "error");
      return;
    }

    CLOUD.applyHealth(row && row.health);
    const hasCloudState = row && row.state && row.state.days;
    const legacy = STORE.legacyPending();
    state = hasCloudState ? STORE.normalize(row.state) : STORE.defaultState();
    if (legacy) {
      // Primeiro login neste navegador: junta o que estava só aqui
      state = STORE.mergeLegacy(state, legacy);
      STORE.markLegacyMerged();
    }
    if (legacy || !hasCloudState) {
      STORE.save(state);
      CLOUD.flush();
    } else {
      updateSyncBadge("saved");
    }
    if ((!state.biometrics || state.biometrics.length === 0) && (DATA.baselineBiometrics || []).length) {
      state.biometrics = JSON.parse(JSON.stringify(DATA.baselineBiometrics));
    }
    hideGate();
    render();
  }

  // Volta para o app (ou troca de aparelho): puxa o que for mais novo
  document.addEventListener("visibilitychange", async () => {
    if (document.visibilityState !== "visible" || !CLOUD.getUser()) return;
    if (activeDate !== STORE.todayISO() && document.getElementById("activeDayBadge").textContent === "HOJE") {
      activeDate = STORE.todayISO();
    }
    const row = await CLOUD.fetchIfNewer();
    if (row && row.state) {
      CLOUD.applyHealth(row.health);
      state = STORE.normalize(row.state);
      render();
      showToast("Atualizado com o outro aparelho");
    } else {
      render();
    }
  });

  document.getElementById("authToggle").addEventListener("click", () => {
    authMode = authMode === "signin" ? "signup" : "signin";
    gate.dataset.auth = authMode;
    document.getElementById("authSubmit").textContent = authMode === "signin" ? "Entrar" : "Criar conta";
    document.getElementById("authToggle").textContent =
      authMode === "signin" ? "Primeiro acesso? Criar conta" : "Já tenho conta. Entrar";
    document.getElementById("authPassword").autocomplete = authMode === "signin" ? "current-password" : "new-password";
    setAuthMsg("");
  });

  authForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("authEmail").value.trim();
    const password = document.getElementById("authPassword").value;
    const btn = document.getElementById("authSubmit");
    btn.disabled = true;
    setAuthMsg(authMode === "signin" ? "Entrando…" : "Criando conta…");
    try {
      if (authMode === "signin") {
        await CLOUD.signIn(email, password);
        setAuthMsg("");
        await loadAndStart();
      } else {
        const res = await CLOUD.signUp(email, password);
        if (res.needsConfirmation) {
          setAuthMsg("Conta criada. Confirme pelo link enviado ao seu e-mail e depois entre aqui.", "ok");
        } else {
          await loadAndStart();
        }
      }
    } catch (err) {
      const msg = /invalid login/i.test(err.message)
        ? "E-mail ou senha incorretos."
        : /not confirmed/i.test(err.message)
          ? "E-mail ainda não confirmado. Abra o link que chegou no seu e-mail."
          : err.message;
      setAuthMsg(msg, "error");
    } finally {
      btn.disabled = false;
    }
  });

  document.getElementById("btnSignOut").addEventListener("click", async () => {
    await CLOUD.signOut();
    state = STORE.defaultState();
    document.getElementById("appContent").innerHTML = "";
    setAuthMsg("");
    showGate("login");
  });

  (async function boot() {
    showGate("loading");
    const user = await CLOUD.init();
    if (user) await loadAndStart();
    else showGate("login");
  })();
})();
