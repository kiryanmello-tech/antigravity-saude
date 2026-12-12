// ============================================================================
// PROJETO ANTIGRAVITY | KIRYAN - BASE DE DADOS COMPLETA
// ============================================================================

window.AG_DATA = {
  profile: {
    name: "Kiryan Mello",
    projectName: "Projeto AntiGravity",
    subtitle: "Health, Recomposition & Performance",
    doctor: "Dra. Cintia Sayuri Machado",
    launchDate: "Novembro / 2026",
    quarterLabel: "Nov/2026 – Fev/2027",
    focus: "Recomposição Corporal Limpa: eliminar gordura do tronco (9,2 kg → ≤ 5,5 kg) preservando ≥ 68,0 kg de massa muscular.",
    sleepTargetHours: 8,
    caffeineCutoff: "14:00"
  },

  season2026: {
    source: "Saúde Huawei (baseline até 23/11/2026)",
    baseSessions: 112,
    baseMinutes: 6079, // 101,31 h
    baseKcal: 65968,
    avgKcalPerSession: 589,
    recordMonth: "Setembro",
    recordMinutes: 1100,
    // Minutos por mês (Jan=0 ... Dez=11)
    monthlyMinutes: [340, 270, 460, 0, 70, 330, 780, 900, 1100, 730, 930, 0]
  },

  goals: [
    { id: "weight", label: "Peso Total", baseline: 90.5, current: 90.5, target: 83.0, targetText: "82,0 – 84,0 kg", unit: "kg", lowerIsBetter: true, strategy: "Déficit calórico limpo (~450–550 kcal/dia)" },
    { id: "muscle", label: "Massa Muscular", baseline: 68.0, current: 68.0, target: 68.5, targetText: "≥ 68,0 kg", unit: "kg", lowerIsBetter: false, strategy: "Musculação 5x/sem + 175–185g proteína + Leucina > 3g" },
    { id: "bodyfat", label: "Massa Gorda Total", baseline: 17.7, current: 17.7, target: 10.8, targetText: "10,0 – 11,5 kg (12–14%)", unit: "kg", lowerIsBetter: true, strategy: "Mounjaro + Spinning + Tonus Gym + Musculação" },
    { id: "trunkfat", label: "Gordura do Tronco", baseline: 9.2, current: 9.2, target: 5.5, targetText: "≤ 5,5 kg (≤ 130%)", unit: "kg", lowerIsBetter: true, strategy: "Alvo primário pós-viagem" },
    { id: "subcut", label: "Gordura Subcutânea", baseline: 14.0, current: 14.0, target: 11.5, targetText: "11,0 – 12,0%", unit: "%", lowerIsBetter: true, strategy: "Retornar abaixo do mínimo de Outubro (12,5%)" },
    { id: "visceral", label: "Gordura Visceral", baseline: 6.0, current: 6.0, target: 5.0, targetText: "≤ 5,0", unit: "nível", lowerIsBetter: true, strategy: "Manter excelente perfil metabólico" },
    { id: "tmb", label: "TMB (Basal)", baseline: 1942, current: 1942, target: 1950, targetText: "≥ 1950 kcal", unit: "kcal", lowerIsBetter: false, strategy: "Preservar taxa metabólica via massa magra" }
  ],

  checkpoints: [
    { id: "m1", month: "Mês 1 — Dezembro/2026", target: "Gordura do Tronco < 8,0 kg | Peso ~87,5 kg", done: false },
    { id: "m2", month: "Mês 2 — Janeiro/2027", target: "Gordura do Tronco < 6,5 kg | Peso ~85,0 kg | Massa Muscular ≥ 68,0 kg", done: false },
    { id: "m3", month: "Mês 3 — Fevereiro/2027", target: "Meta Final | Peso 82,0 – 84,0 kg | BF 12–14% | Exames de Controle", done: false }
  ],

  bioimpedance: {
    date: "20/11/2026",
    device: "RelaxFit",
    weight: 90.5,
    bmi: 27.0,
    bmiNote: "Classificado como Pré-obesidade pelo app; desconsiderar devido à alta massa muscular.",
    leanMass: 72.9,
    muscleMass: 68.0,
    skeletalMusclePct: 46.3,
    muscleRatePct: 75.1,
    boneMass: 4.9,
    waterPct: 59.0,
    waterKg: 53.4,
    proteinMass: 14.6,
    proteinPct: 16.1,
    bodyAge: 45,
    bfPct: 19.6,
    segmental: [
      { region: "Braço Esquerdo", muscleKg: 4.2, musclePct: 114, fatKg: 0.9, fatPct: 130, primaryTarget: false },
      { region: "Braço Direito", muscleKg: 4.3, musclePct: 115, fatKg: 0.9, fatPct: 126, primaryTarget: false },
      { region: "Tronco", muscleKg: 31.7, musclePct: 106, fatKg: 9.2, fatPct: 193, primaryTarget: true },
      { region: "Perna Esquerda", muscleKg: 12.1, musclePct: 116, fatKg: 2.8, fatPct: 148, primaryTarget: false },
      { region: "Perna Direita", muscleKg: 12.1, musclePct: 116, fatKg: 2.7, fatPct: 147, primaryTarget: false }
    ],
    historyNotes: [
      "Ago–Out/2026: Fase de maior definição pré-viagem (Subcutânea 12,5%, Visceral 5,0, Massa Gorda 15,0 kg).",
      "Out–Nov/2026 (Viagem Alemanha/China/Vietnã): Acúmulo pontual de +2,7 kg de gordura focado no tronco.",
      "Ganho Adaptativo Positivo: Massa Muscular subiu de 65,9 kg → 68,0 kg (+1,9 kg) e TMB de 1894 → 1942 kcal."
    ]
  },

  exams: [
    {
      category: "Painel Hematológico & Ferro",
      date: "11/12/2026",
      status: "Atenção à Ferritina",
      items: [
        { name: "Hemoglobina", value: "15,6 g/dL (Ref: 13,0–17,0 | Set/26: 14,7 — faixa segura para TRT)", badge: "ok" },
        { name: "Hematócrito", value: "45,2% (Ref: 40,0–50,0% | Set/26: 44,0% — seguro, seguir monitorando)", badge: "ok" },
        { name: "Leucócitos & Plaquetas", value: "8.890 /µL e 373.000 /µL (Série branca e plaquetas normais)", badge: "ok" },
        { name: "Ferritina Sérica", value: "36,1 ng/mL (Ref: 22–322 | Pico 139,5 em Set/26 foi pós-ferro IV; estoque caiu rápido — reavaliar c/ Dra. Cintia)", badge: "warn" }
      ]
    },
    {
      category: "Perfil Lipídico",
      date: "11/12/2026",
      status: "LDL Ótimo · HDL Baixo",
      items: [
        { name: "Colesterol Total", value: "120,0 mg/dL (Ref: < 190 | Menor marca do histórico vs. 157 em Set/26)", badge: "ok" },
        { name: "LDL-C & Não-HDL", value: "LDL 68 mg/dL | Não-HDL 83 mg/dL (Excelente resposta à Rosuvastatina)", badge: "ok" },
        { name: "Triglicérides & VLDL", value: "TG 73,0 mg/dL | VLDL 15 mg/dL (Melhor marca histórica; TG/HDL = 1,97)", badge: "ok" },
        { name: "HDL - Colesterol", value: "37 mg/dL (Ref: > 40 | Queda 60 → 50 → 37: Testo suprafisiológica + corte de gorduras/azeite; CT/HDL 3,24 e LDL/HDL 1,84 seguem ótimos)", badge: "warn" }
      ]
    },
    {
      category: "Painel Hormonal",
      date: "11/12/2026",
      status: "Ajustar c/ Médica",
      items: [
        { name: "Testosterona Total", value: "1.346,4 ng/dL (Coleta 5 dias pós-Enantato = já perto do vale; dose suprafisiológica — avaliar ajuste c/ Dra. Cintia)", badge: "warn" },
        { name: "Estradiol (E2)", value: "50,7 pg/mL (Ref: ≤ 39,8 | Relato de sono ruim/curto; avaliar redução da dose de Testo para baixar E2 e melhorar sono)", badge: "warn" },
        { name: "LH & FSH", value: "LH 0,2 mUI/mL | FSH 0,5 mUI/mL (Eixo HPT suprimido — esperado na TRT exógena)", badge: "warn" },
        { name: "DHT", value: "Resultado pendente no laboratório (Set/26: 481 pg/mL)", badge: "warn" }
      ]
    },
    {
      category: "Ultrassonografia de Abdome Total",
      date: "Maio / 2026",
      status: "Normal",
      items: [
        { name: "Fígado", value: "Dimensões normais, sem esteatose hepática", badge: "ok" },
        { name: "Vesícula Biliar", value: "Paredes finas, sem cálculos", badge: "ok" },
        { name: "Vias Biliares & Pâncreas", value: "Calibres normais e textura mantida", badge: "ok" },
        { name: "Rins (D e E)", value: "Preservados, sem litíase ou hidronefrose", badge: "ok" },
        { name: "Baço & Aorta Abdominal", value: "Sem alterações estruturais", badge: "ok" }
      ]
    }
  ],

  medicalChecklist: [
    { id: "mc1", title: "Duplicidade de CoQ10", desc: "Definir entre CavaQ10 50 mg (alta absorção) vs. CoQ10 150 mg + Ômega 3.", done: false },
    { id: "mc2", title: "Ferritina Pós-Ferro IV (139,5 → 36,1 ng/mL)", desc: "Pico de Set/26 foi do ferro endovenoso; estoque caiu em 3 meses com TRT + treinos. Avaliar manutenção oral/investigação com Dra. Cintia.", done: false },
    { id: "mc8", title: "Ajuste de TRT, Sono Ruim & HDL 37", desc: "Coleta feita 5 dias pós-Enantato ainda deu 1.346 ng/dL (vale alto) + E2 50,7 + sono curto/ruim + HDL 37. Avaliar ajuste de dose/frequência com Dra. Cintia.", done: false },
    { id: "mc9", title: "Conferir DHT Pendente (Laudo 11/12/2026)", desc: "Assim que o Frischmann liberar o DHT, registrar no painel e enviar à Dra. Cintia.", done: false },
    { id: "mc3", title: "Separar Manipulado 1 (Sono)", desc: "Passar D3 5000UI + K2 + Complexo B para manhã/almoço e deixar Magnésio Glicinato puro (300–400mg) à noite.", done: false },
    { id: "mc4", title: "Auditoria de Rótulos (Zinco & Mounjaro)", desc: "Confirmar Zinco 7 mg (vs. 0,7 mg) e Mounjaro 2,5 mg/sem (vs. 25 mg).", done: false },
    { id: "mc5", title: "Avaliar Creatina Monohidratada (5g/dia)", desc: "Confirmar inclusão para blindar massa muscular em déficit com 7 dias de treino.", done: false },
    { id: "mc6", title: "Monitoramento Pressórico (2x/sem)", desc: "Registrar PA em repouso 2x/semana pela sinergia Venvanse + TRT.", done: false },
    { id: "mc7", title: "Cinética Venvanse + Mounjaro", desc: "Acompanhar se o esvaziamento gástrico lento atrasa o efeito matinal do Venvanse.", done: false }
  ],

  // 0 = Domingo, 1 = Segunda, ..., 6 = Sábado
  workouts: {
    1: {
      dayName: "Segunda-feira",
      shortDay: "SEG",
      title: "Push A — Peito, Tríceps & Core",
      type: "Musculação",
      duration: "55–65 min",
      focus: "Hipertrofia de peitoral superior/médio, tríceps e estabilidade de core (poupa pernas do Tonus).",
      color: "#38bdf8",
      exercises: [
        { id: "seg-1", name: "Supino Inclinado com Halteres", sets: 4, reps: "8–10", rest: 120, defaultWeight: 26, rir: "RIR 1–2" },
        { id: "seg-2", name: "Supino Reto (Máquina ou Barra)", sets: 3, reps: "8–10", rest: 120, defaultWeight: 60, rir: "RIR 1–2" },
        { id: "seg-3", name: "Crucifixo na Polia (Cross-over)", sets: 3, reps: "12–15", rest: 75, defaultWeight: 15, rir: "RIR 0–1" },
        { id: "seg-4", name: "Desenvolvimento com Halteres (75°)", sets: 3, reps: "10–12", rest: 90, defaultWeight: 18, rir: "RIR 1–2" },
        { id: "seg-5", name: "Tríceps Corda na Polia", sets: 3, reps: "10–12", rest: 75, defaultWeight: 25, rir: "RIR 0–1" },
        { id: "seg-6", name: "Tríceps Francês (Polia ou Halter)", sets: 3, reps: "10–12", rest: 75, defaultWeight: 20, rir: "RIR 0–1" },
        { id: "seg-7", name: "Prancha Abdominal + Elevação de Pernas", sets: 3, reps: "45s + 12", rest: 60, defaultWeight: 0, rir: "Controle" }
      ]
    },
    2: {
      dayName: "Terça-feira",
      shortDay: "TER",
      title: "Pull A — Costas & Bíceps",
      type: "Musculação",
      duration: "55–65 min",
      focus: "Largura e espessura dorsal, deltoide posterior e flexores de cotovelo.",
      color: "#34d399",
      exercises: [
        { id: "ter-1", name: "Puxada Alta Aberta (Pulley)", sets: 4, reps: "8–10", rest: 120, defaultWeight: 55, rir: "RIR 1–2" },
        { id: "ter-2", name: "Remada Curvada ou Apoiada no Peito", sets: 4, reps: "8–10", rest: 120, defaultWeight: 50, rir: "RIR 1–2" },
        { id: "ter-3", name: "Remada Baixa Triângulo (Polia)", sets: 3, reps: "10–12", rest: 90, defaultWeight: 50, rir: "RIR 1–2" },
        { id: "ter-4", name: "Pulldown Braço Estendido (Corda)", sets: 3, reps: "12–15", rest: 75, defaultWeight: 25, rir: "RIR 0–1" },
        { id: "ter-5", name: "Crucifixo Inverso ou Face Pull", sets: 3, reps: "12–15", rest: 60, defaultWeight: 20, rir: "RIR 0–1" },
        { id: "ter-6", name: "Rosca Direta com Barra W", sets: 3, reps: "8–10", rest: 75, defaultWeight: 24, rir: "RIR 0–1" },
        { id: "ter-7", name: "Rosca Martelo com Halteres", sets: 3, reps: "10–12", rest: 75, defaultWeight: 14, rir: "RIR 0–1" }
      ]
    },
    3: {
      dayName: "Quarta-feira",
      shortDay: "QUA",
      title: "Legs — Pernas Completo",
      type: "Musculação",
      duration: "60–65 min",
      focus: "Posicionamento estratégico: 72h após o Tonus e 72h antes do Spinning de sábado.",
      color: "#f43f5e",
      exercises: [
        { id: "qua-1", name: "Agachamento Livre ou Hack Machine", sets: 4, reps: "8–10", rest: 150, defaultWeight: 80, rir: "RIR 1–2" },
        { id: "qua-2", name: "Leg Press 45°", sets: 3, reps: "10–12", rest: 120, defaultWeight: 160, rir: "RIR 1–2" },
        { id: "qua-3", name: "Cadeira Extensora (pico 1s)", sets: 3, reps: "12–15", rest: 75, defaultWeight: 50, rir: "RIR 0–1" },
        { id: "qua-4", name: "Mesa ou Cadeira Flexora", sets: 4, reps: "10–12", rest: 90, defaultWeight: 45, rir: "RIR 0–1" },
        { id: "qua-5", name: "Stiff com Halteres ou Barra", sets: 3, reps: "8–10", rest: 120, defaultWeight: 50, rir: "RIR 1–2" },
        { id: "qua-6", name: "Panturrilha em Pé", sets: 4, reps: "12–15", rest: 60, defaultWeight: 50, rir: "RIR 0–1" }
      ]
    },
    4: {
      dayName: "Quinta-feira",
      shortDay: "QUI",
      title: "Ombros, Braços & Core",
      type: "Musculação",
      duration: "50–60 min",
      focus: "Deltoide lateral/posterior para estética de tronco em V + volume direcionado de braços.",
      color: "#fbbf24",
      exercises: [
        { id: "qui-1", name: "Elevação Lateral com Halteres", sets: 4, reps: "12–15", rest: 60, defaultWeight: 10, rir: "RIR 0–1" },
        { id: "qui-2", name: "Elevação Lateral na Polia (Unilateral)", sets: 3, reps: "12–15", rest: 60, defaultWeight: 7.5, rir: "RIR 0–1" },
        { id: "qui-3", name: "Face Pull na Polia", sets: 3, reps: "12–15", rest: 60, defaultWeight: 20, rir: "RIR 0–1" },
        { id: "qui-4", name: "Rosca Inclinada Halteres (45°)", sets: 3, reps: "10–12", rest: 75, defaultWeight: 12, rir: "RIR 0–1" },
        { id: "qui-5", name: "Tríceps Testa com Barra W", sets: 3, reps: "10–12", rest: 75, defaultWeight: 24, rir: "RIR 0–1" },
        { id: "qui-6", name: "Rosca Scott (Máquina ou Barra)", sets: 3, reps: "10–12", rest: 75, defaultWeight: 25, rir: "RIR 0–1" },
        { id: "qui-7", name: "Tríceps Unilateral na Polia", sets: 3, reps: "12–15", rest: 60, defaultWeight: 12.5, rir: "RIR 0–1" },
        { id: "qui-8", name: "Abdominal Supra na Polia (Corda)", sets: 3, reps: "15", rest: 60, defaultWeight: 30, rir: "Controle" }
      ]
    },
    5: {
      dayName: "Sexta-feira",
      shortDay: "SEX",
      title: "Upper — Peito & Costas (2º Estímulo)",
      type: "Musculação",
      duration: "55–60 min",
      focus: "Frequência 2x/semana de tronco superior poupando coxas para o Spinning de sábado.",
      color: "#a78bfa",
      exercises: [
        { id: "sex-1", name: "Supino Reto com Halteres", sets: 3, reps: "8–10", rest: 120, defaultWeight: 28, rir: "RIR 1–2" },
        { id: "sex-2", name: "Remada Unilateral Halter (Serrote)", sets: 3, reps: "8–10", rest: 90, defaultWeight: 28, rir: "RIR 1–2" },
        { id: "sex-3", name: "Peck Deck (Voador)", sets: 3, reps: "12–15", rest: 75, defaultWeight: 50, rir: "RIR 0–1" },
        { id: "sex-4", name: "Puxada Neutra Fechada (Pulley)", sets: 3, reps: "10–12", rest: 90, defaultWeight: 55, rir: "RIR 1–2" },
        { id: "sex-5", name: "Elevação Lateral na Máquina", sets: 3, reps: "12–15", rest: 60, defaultWeight: 25, rir: "RIR 0–1" },
        { id: "sex-6", name: "Panturrilha Sentado (leve)", sets: 3, reps: "15", rest: 60, defaultWeight: 30, rir: "Moderado" }
      ]
    },
    6: {
      dayName: "Sábado",
      shortDay: "SÁB",
      title: "Velocity (Spinning)",
      type: "Velocity / Bike",
      duration: "45 min",
      defaultMinutes: 45,
      defaultKcal: 650,
      simpleLog: true,
      focus: "Aula de bike indoor na Velocity (Z2–Z4) para acelerar déficit calórico e queima da gordura do tronco. +1L de água com eletrólitos.",
      color: "#fb923c",
      exercises: []
    },
    0: {
      dayName: "Domingo",
      shortDay: "DOM",
      title: "Tonus Gym — Full Body",
      type: "Tonus Gym",
      duration: "50 min",
      defaultMinutes: 50,
      defaultKcal: 650,
      simpleLog: true,
      focus: "Aula coletiva metabólica de corpo inteiro na Tonus Gym (~650 kcal). Resistência muscular global, core e alto gasto energético.",
      color: "#ec4899",
      exercises: []
    }
  },

  // Modalidades livres / studio (faça em qualquer dia — registro direto sem séries de musculação)
  extraWorkouts: {
    "extra-tonus-full": {
      id: "extra-tonus-full",
      shortLabel: "Tonus · Full Body",
      group: "Tonus Gym",
      title: "Tonus Gym — Full Body",
      type: "Tonus Gym",
      duration: "50 min",
      defaultMinutes: 50,
      defaultKcal: 650,
      simpleLog: true,
      focus: "Aula Full Body na Tonus Gym — corpo inteiro em alta intensidade metabólica (média 650 kcal).",
      exercises: []
    },
    "extra-tonus-upper": {
      id: "extra-tonus-upper",
      shortLabel: "Tonus · Upper Body",
      group: "Tonus Gym",
      title: "Tonus Gym — Upper Body",
      type: "Tonus Gym",
      duration: "50 min",
      defaultMinutes: 50,
      defaultKcal: 650,
      simpleLog: true,
      focus: "Aula Upper Body na Tonus Gym — foco em superiores, ombros, costas, peito e braços (média 650 kcal).",
      exercises: []
    },
    "extra-tonus-low": {
      id: "extra-tonus-low",
      shortLabel: "Tonus · Low Body",
      group: "Tonus Gym",
      title: "Tonus Gym — Low Body",
      type: "Tonus Gym",
      duration: "50 min",
      defaultMinutes: 50,
      defaultKcal: 650,
      simpleLog: true,
      focus: "Aula Low Body na Tonus Gym — foco em membros inferiores com alto gasto calórico (média 650 kcal).",
      exercises: []
    },
    "extra-tonus-abs": {
      id: "extra-tonus-abs",
      shortLabel: "Tonus · Abs & Glúteos",
      group: "Tonus Gym",
      title: "Tonus Gym — Abs & Glúteos",
      type: "Tonus Gym",
      duration: "50 min",
      defaultMinutes: 50,
      defaultKcal: 650,
      simpleLog: true,
      focus: "Aula Abs & Glúteos na Tonus Gym — foco em core, abdômen e cadeia posterior (média 650 kcal).",
      exercises: []
    },
    "extra-velocity": {
      id: "extra-velocity",
      shortLabel: "Velocity (Spinning)",
      group: "Cardio Studio",
      title: "Velocity (Spinning)",
      type: "Velocity / Bike",
      duration: "45 min",
      defaultMinutes: 45,
      defaultKcal: 650,
      simpleLog: true,
      focus: "Aula de Spinning na Velocity — intervalado de alta intensidade e oxidação lipídica (média 650 kcal).",
      exercises: []
    },
    "extra-futebol": {
      id: "extra-futebol",
      shortLabel: "Futebol",
      group: "Esporte",
      title: "Futebol / Society",
      type: "Esporte",
      duration: "60–90 min",
      defaultMinutes: 70,
      defaultKcal: 740,
      simpleLog: true,
      focus: "Cardio intermitente de alta intensidade — acelerador de queima de gordura do tronco.",
      exercises: []
    },
    "extra-peteca": {
      id: "extra-peteca",
      shortLabel: "Peteca",
      group: "Esporte",
      title: "Peteca / Quadra",
      type: "Esporte",
      duration: "60 min",
      defaultMinutes: 60,
      defaultKcal: 540,
      simpleLog: true,
      focus: "Agilidade, potência de membros inferiores e alto gasto energético.",
      exercises: []
    },
    "extra-cardio": {
      id: "extra-cardio",
      shortLabel: "Cardio / Corrida",
      group: "Cardio",
      title: "Corrida / Esteira / Caminhada Inclinada",
      type: "Cardio",
      duration: "40 min",
      defaultMinutes: 40,
      defaultKcal: 430,
      simpleLog: true,
      focus: "Zona 2 (130–145 bpm) para oxidação pura de gordura sem fadigar o SNC.",
      exercises: []
    },
    "extra-custom": {
      id: "extra-custom",
      shortLabel: "Treino Livre",
      group: "Personalizado",
      title: "Treino Livre / Personalizado",
      type: "Personalizado",
      duration: "Livre",
      defaultMinutes: 50,
      defaultKcal: 500,
      simpleLog: false,
      isCustom: true,
      focus: "Monte e registre qualquer treino de musculação ou personalizado com exercícios livres.",
      exercises: [
        { id: "ex-cust-1", name: "Exercício 1", sets: 3, reps: "10–12", rest: 90, defaultWeight: 0, rir: "RIR 1–2" }
      ]
    }
  },

  nutritionTargets: {
    weekday: { kcal: 2275, kcalRange: "2.200 – 2.350", protein: 180, carbs: 225, fat: 60, waterMl: 4000, fiber: 28 },
    weekend: { kcal: 2375, kcalRange: "2.300 – 2.450", protein: 175, carbs: 255, fat: 60, waterMl: 4500, fiber: 28 }
  },

  // Banco rápido de alimentos brasileiros + Shake AntiGravity
  foodPresets: [
    { id: "shake-ag", name: "Shake AntiGravity (300ml Leite + 15g Albumina + 20g Whey)", meal: "Pós-Treino", kcal: 345, protein: 35.5, carbs: 18, fat: 10.5, tag: "Destaque" },
    { id: "ovos-3", name: "3 Ovos Inteiros Mexidos/Cozidos", meal: "Café da Manhã", kcal: 225, protein: 19, carbs: 1.5, fat: 15, tag: "Proteína" },
    { id: "clara-100", name: "Clara de Ovo Pasteurizada (100g / ~3 claras)", meal: "Café da Manhã", kcal: 52, protein: 11, carbs: 0.7, fat: 0.2, tag: "Proteína" },
    { id: "pao-ferm", name: "Pão de Fermentação Natural (2 fatias / 80g)", meal: "Café da Manhã", kcal: 205, protein: 7, carbs: 40, fat: 1.5, tag: "Carbo" },
    { id: "cottage-100", name: "Queijo Cottage (100g)", meal: "Café da Manhã", kcal: 98, protein: 12, carbs: 3.4, fat: 4.3, tag: "Proteína" },
    { id: "frango-180", name: "Peito de Frango Grelhado (180g pronto)", meal: "Almoço", kcal: 295, protein: 56, carbs: 0, fat: 6.5, tag: "Proteína" },
    { id: "patinho-180", name: "Patinho Moído Refogado (180g pronto)", meal: "Almoço", kcal: 340, protein: 52, carbs: 0, fat: 13, tag: "Proteína" },
    { id: "tilapia-200", name: "Filé de Tilápia Grelhado (200g pronto)", meal: "Jantar", kcal: 256, protein: 52, carbs: 0, fat: 5.2, tag: "Proteína" },
    { id: "salmao-160", name: "Salmão Grelhado (160g pronto)", meal: "Jantar", kcal: 330, protein: 35, carbs: 0, fat: 20, tag: "Proteína" },
    { id: "arroz-150", name: "Arroz Branco Cozido (150g)", meal: "Almoço", kcal: 195, protein: 3.8, carbs: 42, fat: 0.4, tag: "Carbo" },
    { id: "feijao-100", name: "Feijão Carioca Cozido (100g / 1 concha)", meal: "Almoço", kcal: 76, protein: 4.8, carbs: 13.6, fat: 0.5, tag: "Carbo" },
    { id: "batata-200", name: "Batata Inglesa / Purê (200g)", meal: "Jantar", kcal: 170, protein: 4, carbs: 38, fat: 0.2, tag: "Carbo" },
    { id: "yopro-250", name: "Iogurte Proteico YoPRO / Grego 15g (250ml)", meal: "Lanche", kcal: 145, protein: 15, carbs: 16, fat: 2, tag: "Lanche" },
    { id: "whey-30", name: "Whey Protein (1 scoop / 30g)", meal: "Lanche", kcal: 120, protein: 24, carbs: 3, fat: 1.5, tag: "Proteína" },
    { id: "banana-1", name: "Banana Prata Média (1 un / 80g)", meal: "Pré-Treino", kcal: 78, protein: 1, carbs: 20, fat: 0.2, tag: "Fruta" },
    { id: "mamao-150", name: "Mamão Papaia / Fruta (150g)", meal: "Café da Manhã", kcal: 65, protein: 0.8, carbs: 16, fat: 0.2, tag: "Fruta" },
    { id: "aveia-30", name: "Aveia em Flocos (30g)", meal: "Lanche", kcal: 115, protein: 4.2, carbs: 19, fat: 2.2, tag: "Carbo" },
    { id: "azeite-10", name: "Azeite de Oliva Extra Virgem (1 col. sopa / 10ml)", meal: "Almoço", kcal: 88, protein: 0, carbs: 0, fat: 10, tag: "Gordura" },
    { id: "salada-leg", name: "Salada Verde + Legumes Cozidos (à vontade)", meal: "Almoço", kcal: 55, protein: 2.5, carbs: 10, fat: 0.5, tag: "Fibras" }
  ],

  protocolSchedule: [
    {
      id: "p1",
      time: "06:30 – 07:00",
      period: "Ao Acordar (Jejum)",
      title: "Venvanse 50 mg + Olmesartana 20 mg + Sertralina 50 mg",
      category: "Medicação",
      sleepImpact: "high",
      note: "Tomar o mais cedo possível com 300 ml de água. Compensa o esvaziamento gástrico lento do Mounjaro e evita insônia à noite."
    },
    {
      id: "p2",
      time: "08:00",
      period: "Café da Manhã",
      title: "CoQ10 150 mg + Ômega 3 + Vit E + Maca 2 g + Feno-grego 2,8 g",
      category: "Suplemento",
      sleepImpact: "ok",
      note: "Lipossolúveis exigem a gordura boa do café (ovos/azeite). Maca e CoQ10 dão disposição diurna sem prejudicar o sono."
    },
    {
      id: "p3",
      time: "12:30",
      period: "Almoço",
      title: "Vitamina C + Ferro Quelato (até revisão médica)",
      category: "Suplemento",
      sleepImpact: "ok",
      note: "Aguardar 1h antes/depois sem café, chá, matcha ou leite. ATUALIZAÇÃO 11/12: ferritina caiu para 36,1 ng/mL — manter até revisão com a Dra. Cintia."
    },
    {
      id: "p4",
      time: "Até 13:30 – 14:00",
      period: "Corte de Cafeína",
      title: "Matcha 5 g (ou último café do dia)",
      category: "Termogênico",
      sleepImpact: "warn",
      note: "ALERTA SONO: 5 g de Matcha têm 100–175 mg de cafeína. Não usar no shake após 14h para preservar sono profundo."
    },
    {
      id: "p5",
      time: "Pós-Treino",
      period: "Janela Anabólica",
      title: "Shake AntiGravity (300 ml leite + 15 g albumina + 20 g whey)",
      category: "Hipertrofia",
      sleepImpact: "ok",
      note: "~35,5 g proteína + >3 g leucina (absorção trifásica). Se treinar após 14h, fazer SEM Matcha."
    },
    {
      id: "p6",
      time: "19:30 – 20:00",
      period: "Jantar",
      title: "Manipulado 1 (Mg 250mg + D3 5000UI + K2 + B) + Zinco Quelato 7 mg",
      category: "Recuperação",
      sleepImpact: "warn",
      note: "Longe do Ferro. Se notar sono agitado pela D3/Complexo B, testar Manipulado 1 no almoço e pedir separação à Dra. Cintia."
    },
    {
      id: "p7",
      time: "21:30 – 22:00",
      period: "Ceia / Pré-Sono",
      title: "Rosuvastatina 10 mg",
      category: "Medicação",
      sleepImpact: "ok",
      note: "Rotina fixa noturna para controle de LDL e proteção vascular; não interfere no sono."
    },
    {
      id: "p8",
      time: "22:30 – 23:00",
      period: "Higiene do Sono",
      title: "Quarto escuro/fresco, zero telas, alvo 7h30–8h",
      category: "Sono",
      sleepImpact: "high",
      note: "Pico de GH, síntese proteica e controle de cortisol acontecem no sono profundo."
    }
  ],

  weeklyInjectables: [
    {
      id: "inj-mounjaro",
      name: "Mounjaro (Tirzepatida 2,5 mg SC)",
      frequency: "1x por semana (dia fixo)",
      suggestedDay: "Domingo à noite (pós-Tonus) ou Sexta à noite",
      note: "Aplicar domingo à noite mantém energia estável no Spinning/Tonus e dá pico de saciedade na semana."
    },
    {
      id: "inj-trt",
      name: "Enantato de Testosterona (TRT)",
      frequency: "Conforme prescrição da Dra. Cintia",
      suggestedDay: "Manter dias fixos da semana",
      note: "Regularidade evita picos/vales de Estradiol (E2), humor e qualidade do sono."
    }
  ]
};
