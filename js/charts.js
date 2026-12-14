// ============================================================================
// K-HEALTH | GRÁFICOS BIOMÉTRICOS DE ESTÚDIO (Eight Sleep / Oura Aesthetic)
// ============================================================================

window.AG_CHARTS = (function () {
  function evolutionChart(biometrics) {
    const pts = (biometrics || [])
      .filter((b) => b.weight != null && !isNaN(Number(b.weight)))
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date));

    if (pts.length === 0) {
      return `<p class="panel-sub">Registre pesagens para visualizar a curva de evolução.</p>`;
    }

    const w = 640;
    const h = 215;
    const padL = 42;
    const padR = 20;
    const padT = 24;
    const padB = 30;

    const weights = pts.map((p) => Number(p.weight));
    const ui = window.AG_DATA.ui || {};
    const gMin = Number(ui.weightGoalMin) || Math.min(...weights);
    const gMax = Number(ui.weightGoalMax) || Math.max(...weights);
    const minW = Math.floor(Math.min(gMin, ...weights) - 1.5);
    const maxW = Math.ceil(Math.max(gMax, ...weights) + 1.5);

    const xOf = (i) =>
      pts.length === 1
        ? padL + (w - padL - padR) / 2
        : padL + (i / (pts.length - 1)) * (w - padL - padR);
    const yOf = (val) => padT + ((maxW - val) / (maxW - minW)) * (h - padT - padB);

    const targetTopY = yOf(gMax);
    const targetBotY = yOf(gMin);
    const targetBandH = Math.max(4, targetBotY - targetTopY);

    const step = Math.max(1, Math.round((maxW - minW) / 4));
    const gridHtml = [0, 1, 2, 3, 4].map((k) => minW + k * step)
      .filter((v) => v >= minW && v <= maxW)
      .map((v) => {
        const y = yOf(v).toFixed(1);
        return `
          <line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="var(--border)" stroke-width="1" />
          <text x="${padL - 8}" y="${Number(y) + 3.5}" text-anchor="end" fill="var(--ink-3)" font-size="11" font-family="Geist Mono, monospace">${v}</text>
        `;
      })
      .join("");

    const coords = pts.map((p, i) => ({ x: xOf(i), y: yOf(Number(p.weight)), p }));
    const linePoints = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
    const areaPath =
      coords.length > 1
        ? `M ${coords[0].x.toFixed(1)},${h - padB} ` +
          coords.map((c) => `L ${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ") +
          ` L ${coords[coords.length - 1].x.toFixed(1)},${h - padB} Z`
        : "";

    const dots = coords
      .map(({ x, y, p }) => {
        const shortDate = p.date.slice(5).split("-").reverse().join("/");
        return `
          <g>
            <title>${shortDate}: ${Number(p.weight).toFixed(1)} kg</title>
            <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7" fill="var(--accent-soft)" />
            <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4" fill="var(--accent)" stroke="var(--bg)" stroke-width="2" />
            <text x="${x.toFixed(1)}" y="${(y - 12).toFixed(1)}" text-anchor="middle" fill="var(--ink)" font-size="11" font-weight="600" font-family="Geist Mono, monospace">${Number(p.weight).toFixed(1)}</text>
            <text x="${x.toFixed(1)}" y="${h - 8}" text-anchor="middle" fill="var(--ink-2)" font-size="11" font-family="Geist Mono, monospace">${shortDate}</text>
          </g>
        `;
      })
      .join("");

    return `
      <svg viewBox="0 0 ${w} ${h}" style="width:100%; height:auto; display:block;">
        <defs>
          <linearGradient id="agAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.22" />
            <stop offset="100%" stop-color="var(--accent)" stop-opacity="0" />
          </linearGradient>
        </defs>
        ${gridHtml}
        <rect x="${padL}" y="${targetTopY.toFixed(1)}" width="${w - padL - padR}" height="${targetBandH.toFixed(1)}"
          fill="var(--accent-soft)" rx="4" />
        <line x1="${padL}" y1="${targetTopY.toFixed(1)}" x2="${w - padR}" y2="${targetTopY.toFixed(1)}"
          stroke="var(--accent)" stroke-dasharray="3 4" stroke-width="1" opacity="0.6" />
        <text x="${w - padR}" y="${(targetTopY - 5).toFixed(1)}" text-anchor="end" fill="var(--accent)" font-size="11" font-weight="600" font-family="Geist Mono, monospace">${(window.AG_DATA.ui && window.AG_DATA.ui.weightGoal) ? "ZONA META " + window.AG_DATA.ui.weightGoal.toUpperCase() : ""}</text>
        ${areaPath ? `<path d="${areaPath}" fill="url(#agAreaGrad)" />` : ""}
        ${coords.length > 1 ? `<polyline fill="none" stroke="var(--accent)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" points="${linePoints}" />` : ""}
        ${dots}
      </svg>
    `;
  }

  function seasonBarChart(monthlyMinutes, recordMin, activeMonthIdx) {
    const labels = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"];
    const w = 680;
    const h = 205;
    const padL = 36;
    const padR = 14;
    const padT = 28;
    const padB = 28;
    const maxVal = Math.max(1220, ...monthlyMinutes) * 1.06;
    const chartW = w - padL - padR;
    const chartH = h - padT - padB;
    const slotW = chartW / 12;
    const barW = Math.min(26, slotW * 0.54);

    const yOf = (val) => padT + chartH - (val / maxVal) * chartH;
    const recordY = yOf(recordMin);

    const gridLines = [0, 300, 600, 900, 1200]
      .filter((v) => v <= maxVal)
      .map((v) => {
        const y = yOf(v).toFixed(1);
        return `
          <line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="var(--border)" stroke-width="1" />
          <text x="${padL - 7}" y="${Number(y) + 3.5}" text-anchor="end" fill="var(--ink-3)" font-size="11" font-family="Geist Mono, monospace">${v}</text>
        `;
      })
      .join("");

    const bars = monthlyMinutes
      .map((val, i) => {
        const cx = padL + i * slotW + slotW / 2;
        const x = (cx - barW / 2).toFixed(1);
        const barH = Math.max(0, (val / maxVal) * chartH);
        const y = (padT + chartH - barH).toFixed(1);
        const isCurrent = i === activeMonthIdx;
        const fill = isCurrent ? "url(#agBarActive)" : "url(#agBarMuted)";
        return `
          <g>
            <title>${labels[i]}: ${Math.round(val)} min</title>
            ${val > 0 ? `<rect x="${x}" y="${y}" width="${barW}" height="${barH.toFixed(1)}" rx="6" fill="${fill}" />` : ""}
            ${val > 0 && (isCurrent || val === recordMin) ? `<text x="${cx.toFixed(1)}" y="${(Number(y) - 7).toFixed(1)}" text-anchor="middle" fill="${isCurrent ? "var(--accent)" : "var(--ink-2)"}" font-size="11" font-weight="600" font-family="Geist Mono, monospace">${Math.round(val)}</text>` : ""}
            <text x="${cx.toFixed(1)}" y="${h - 8}" text-anchor="middle" fill="${isCurrent ? "var(--ink)" : "var(--ink-3)"}" font-size="11" font-weight="${isCurrent ? "600" : "500"}" font-family="Geist Mono, monospace">${labels[i]}</text>
          </g>
        `;
      })
      .join("");

    return `
      <svg viewBox="0 0 ${w} ${h}" style="width:100%; height:auto; display:block;">
        <defs>
          <linearGradient id="agBarActive" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--accent)" />
            <stop offset="100%" stop-color="var(--accent)" stop-opacity="0.28" />
          </linearGradient>
          <linearGradient id="agBarMuted" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--ink-3)" stop-opacity="0.45" />
            <stop offset="100%" stop-color="var(--ink-3)" stop-opacity="0.12" />
          </linearGradient>
        </defs>
        ${gridLines}
        <line x1="${padL}" y1="${recordY.toFixed(1)}" x2="${w - padR}" y2="${recordY.toFixed(1)}"
          stroke="var(--sand)" stroke-dasharray="4 4" stroke-width="1.1" opacity="0.85" />
        <text x="${w - padR}" y="${(recordY - 6).toFixed(1)}" text-anchor="end" fill="var(--sand)" font-size="11" font-weight="600" font-family="Geist Mono, monospace">RECORDE SET · ${recordMin} MIN</text>
        ${bars}
      </svg>
    `;
  }

  function segmentalBodyMap(segmental, activeKey = "overview") {
    const presets = (window.AG_BODY3D && window.AG_BODY3D.CAMERA_PRESETS) || {};
    const label = (presets[activeKey] && presets[activeKey].label) || "3D INTERATIVO · ARRASTE 360°";

    return `
      <div class="body-stage" id="body3dStage">
        <div class="stage-top-bar">
          <span class="tag" id="stageCamLabel" style="background:rgba(14,17,21,0.82); backdrop-filter:blur(10px);">${label}</span>
          ${activeKey !== "overview"
            ? `<button type="button" class="cam-btn active" data-action="select-body-segment" data-seg="overview">← Geral</button>`
            : ``}
        </div>

        <div class="stage-tools-bar" id="body3dToolsBar">
          <button type="button" class="stage-tool-btn active" data-body-mode="studio" title="Visual Estúdio Biométrico">Estúdio</button>
          <button type="button" class="stage-tool-btn" data-body-mode="xray" title="Modo Raio-X Holográfico">Raio-X</button>
          <button type="button" class="stage-tool-btn" data-body-mode="wire" title="Topologia Anatômica 3D">Malha</button>
          <button type="button" class="stage-tool-btn active" id="btnBodyAutoSpin" title="Alternar rotação automática">↻ Girar</button>
          <div class="stage-zoom-group">
            <button type="button" class="stage-tool-btn" id="btnBodyZoomIn" title="Aproximar (Zoom +)">+</button>
            <button type="button" class="stage-tool-btn" id="btnBodyZoomOut" title="Afastar (Zoom −)">−</button>
          </div>
        </div>

        <div id="body3dHoverTip" class="stage-hover-tooltip"></div>

        <div id="body3dCanvasMount" style="width:100%; height:100%; position:relative;"></div>

        <div class="stage-cam-bar">
          ${[
            ["overview", "Geral 360°"],
            ["armR", "Braço D"],
            ["armL", "Braço E"],
            ["trunk", "Tronco"],
            ["legR", "Perna D"],
            ["legL", "Perna E"]
          ]
            .map(
              ([key, lbl]) =>
                `<button type="button" class="cam-btn ${activeKey === key ? "active" : ""}" data-action="select-body-segment" data-seg="${key}">${lbl}</button>`
            )
            .join("")}
        </div>
      </div>


      <div class="morph-control-card" id="bodyMorphCard">
        <div class="morph-header">
          <span class="morph-title">Simulador 3D · Recomposição Corporal</span>
          <span class="morph-readout" id="bodyMorphReadout">Hoje</span>
        </div>
        <div class="morph-slider-row">
          <input type="range" id="bodyMorphSlider" class="morph-slider" min="0" max="100" value="0" aria-label="Simular evolução corporal de Hoje para Meta" />
          <button type="button" class="btn btn-outline btn-sm" id="btnBodyMorphPlay" style="min-width:84px;">▶ Animar</button>
        </div>
        <div class="morph-ends">
          <span>HOJE</span>
          <span>META${(window.AG_DATA.ui && window.AG_DATA.ui.weightGoal) ? " (" + window.AG_DATA.ui.weightGoal + ")" : ""}</span>
        </div>
      </div>
    `;
  }

  return { evolutionChart, seasonBarChart, segmentalBodyMap };
})();
