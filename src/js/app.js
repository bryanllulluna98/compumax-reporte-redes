import { DEFAULT_DATA } from './defaultData.js';
import { parseUploadedFiles } from './parsers.js';
import { computeAnalytics } from './analytics.js';

let currentState = {
  raw: DEFAULT_DATA,
  analytics: computeAnalytics(DEFAULT_DATA.ttDaily, DEFAULT_DATA.fbPosts),
  charts: {},
  currentSlide: 0,
  queuedFiles: []
};

const fmt = (n) => Number(n || 0).toLocaleString('es-EC');

function destroyCharts() {
  Object.values(currentState.charts).forEach(ch => {
    if (ch && typeof ch.destroy === 'function') ch.destroy();
  });
  currentState.charts = {};
}

function renderAll() {
  const A = currentState.analytics;
  const T = A.totals;

  // Header period badge
  document.getElementById('headerPeriod').textContent = A.periodLabel;
  document.getElementById('s1PeriodText').innerHTML =
    `Balance consolidado del período <strong>${A.periodLabel}</strong> (${A.ttDaily.length} días en TikTok · ${A.fbPosts.length} publicaciones en Facebook). ` +
    (T.isAllOrganic
      ? 'El <strong>100% de los resultados fueron orgánicos ($0 en pauta publicitaria)</strong>.'
      : `Alcance mixto: <strong>${fmt(T.fbPaidViews)}</strong> visualizaciones promocionadas en Facebook.`);

  // Slide 1 KPIs
  document.getElementById('kpiTotalViews').textContent = fmt(T.totalViews);
  document.getElementById('kpiTotalViewsSub').innerHTML = `<strong>${fmt(T.ttViews)}</strong> en TikTok (${T.ttSharePct}%) · <strong>${fmt(T.fbViews)}</strong> en Facebook (${T.fbSharePct}%)`;
  document.getElementById('kpiOrganicBadge').textContent = T.isAllOrganic ? '100% Orgánico' : 'Orgánico + Pauta';

  document.getElementById('kpiTotalInt').textContent = fmt(T.totalInteractions);
  document.getElementById('kpiTotalIntSub').innerHTML = `<strong>${fmt(T.ttInteractions)}</strong> en TikTok · <strong>${fmt(T.fbInteractions)}</strong> en Facebook (likes, comentarios y compartidos)`;

  document.getElementById('kpiSignals').textContent = fmt(T.commercialSignals);
  document.getElementById('kpiSignalsSub').innerHTML = `<strong>${fmt(T.ttProfileViews)}</strong> visitas al perfil (TikTok) + <strong>${fmt(T.fbClicks)}</strong> clics en publicaciones (Facebook)`;

  const lastTt = A.comparisons.lastTt;
  const prevTt = A.comparisons.prevTt;
  const delta = A.comparisons.ttPaceDeltaPct;
  if (lastTt) {
    document.getElementById('kpiPace').innerHTML = `${lastTt.viewsPerDay} <span style="font-size:1rem;font-weight:600;color:var(--muted)">views/día</span>`;
    document.getElementById('kpiPaceTitle').textContent = `Ritmo ${lastTt.month}`;
    const badge = document.getElementById('kpiPaceBadge');
    badge.textContent = prevTt ? `${delta >= 0 ? '+' : ''}${delta}% TikTok` : 'TikTok';
    badge.className = `badge ${delta >= 0 ? 'badge-green' : 'badge-amber'}`;
    document.getElementById('kpiPaceSub').innerHTML = prevTt
      ? `En TikTok (${lastTt.days} días) frente a <strong>${prevTt.viewsPerDay}/día</strong> en ${prevTt.month}.` + (lastTt.peakDay ? ` Pico de <strong>${fmt(lastTt.peakDay.views)}</strong> el ${lastTt.peakDay.date}.` : '')
      : `Promedio diario en TikTok (${lastTt.days} días).`;
  }

  // Slide 1 Verdicts
  const topFmt = A.fbFormats[0];
  const secondFmt = A.fbFormats[1];
  const ratioTxt = (topFmt && secondFmt && secondFmt.avgViews > 0)
    ? `generan <strong>${(topFmt.avgViews / secondFmt.avgViews).toFixed(1)}x más vistas</strong>`
    : 'lideran el alcance';
  document.getElementById('s1Verdicts').innerHTML = `
    <div class="insight-box">
      <span class="insight-icon">🚀</span>
      <div class="insight-text"><strong>TikTok es el motor de descubrimiento:</strong> aporta el <strong>${T.ttSharePct}%</strong> de las visualizaciones${lastTt ? ` y promedia <strong>${lastTt.viewsPerDay} views/día</strong> en ${lastTt.month}` : ''}.</div>
    </div>
    <div class="insight-box">
      <span class="insight-icon">🎯</span>
      <div class="insight-text"><strong>Facebook convierte mejor la atención:</strong> logra <strong>${T.fbEngagementRate}%</strong> de interacción (vs <strong>${T.ttEngagementRate}%</strong> en TikTok) y generó <strong>${fmt(T.fbClicks)} clics directos</strong>.</div>
    </div>
    <div class="insight-box">
      <span class="insight-icon">💡</span>
      <div class="insight-text"><strong>Formato ganador en Facebook:</strong> ${topFmt ? `los <strong>${topFmt.type}</strong> ${ratioTxt} (${topFmt.avgViews} views/post y ${topFmt.avgInt} int./post).` : 'Sin datos suficientes de formato.'}</div>
    </div>
  `;

  // Slide 2 Funnel
  document.getElementById('s2TtTitle').innerHTML = `TikTok (${A.ttDaily.length} días) <span class="badge badge-tt">Tráfico al Perfil</span>`;
  document.getElementById('s2TtViews').textContent = `${fmt(T.ttViews)} (100%)`;
  document.getElementById('s2TtIntLabel').textContent = `2. Interacciones (${fmt(T.ttLikes)} Likes, ${fmt(T.ttComments)} Com., ${fmt(T.ttShares)} Comp.)`;
  document.getElementById('s2TtIntVal').textContent = `${fmt(T.ttInteractions)} (${T.ttEngagementRate}%)`;
  document.getElementById('s2TtIntBar').style.width = `${Math.min(100, Math.max(8, T.ttEngagementRate * 12))}%`;
  document.getElementById('s2TtProfVal').textContent = `${fmt(T.ttProfileViews)} (${T.ttProfileRate}%)`;
  document.getElementById('s2TtProfBar').style.width = `${Math.min(100, Math.max(6, T.ttProfileRate * 12))}%`;
  document.getElementById('s2TtFoot').innerHTML = T.ttProfileViews > 0
    ? `Aproximadamente <strong>1 de cada ${Math.round(T.ttViews / T.ttProfileViews)} visualizaciones</strong> termina en una visita al perfil.`
    : 'Sin visitas al perfil registradas en este período.';

  document.getElementById('s2FbTitle').innerHTML = `Facebook (${A.fbPosts.length} posts) <span class="badge badge-fb">Clics Directos</span>`;
  document.getElementById('s2FbViews').textContent = `${fmt(T.fbViews)} (100%)`;
  document.getElementById('s2FbIntLabel').textContent = `2. Interacciones (${fmt(T.fbReactions)} Reacc., ${fmt(T.fbComments)} Com., ${fmt(T.fbShares)} Comp.)`;
  document.getElementById('s2FbIntVal').textContent = `${fmt(T.fbInteractions)} (${T.fbEngagementRate}%)`;
  document.getElementById('s2FbIntBar').style.width = `${Math.min(100, Math.max(8, T.fbEngagementRate * 12))}%`;
  document.getElementById('s2FbClickLabel').textContent = `3. Clics Totales (${fmt(T.fbLinkClicks)} Enlace + ${fmt(T.fbOtherClicks)} Otros clics)`;
  document.getElementById('s2FbClickVal').textContent = `${fmt(T.fbClicks)} (${T.fbClickRate}%)`;
  document.getElementById('s2FbClickBar').style.width = `${Math.min(100, Math.max(6, T.fbClickRate * 12))}%`;
  document.getElementById('s2FbFoot').innerHTML = T.fbClicks > 0
    ? `Aproximadamente <strong>1 de cada ${Math.round(T.fbViews / T.fbClicks)} visualizaciones</strong> genera un clic en la publicación o enlace.`
    : 'Sin clics registrados en este período.';

  // Slide 3 TikTok Cards
  const ttGrid = document.getElementById('s3TtCards');
  ttGrid.style.gridTemplateColumns = `repeat(${Math.min(4, Math.max(1, A.ttMonths.length))}, 1fr)`;
  ttGrid.innerHTML = A.ttMonths.map((m, idx) => {
    const badgeClass = m.isPartial ? 'badge-green' : (idx > 0 && m.viewsPerDay < A.ttMonths[idx - 1].viewsPerDay ? 'badge-amber' : 'badge-tt');
    const badgeTxt = m.isPartial ? `En curso (${m.days}d)` : `${m.days} días`;
    return `<div class="card">
      <div class="card-title">${m.month} <span class="badge ${badgeClass}">${badgeTxt}</span></div>
      <div class="kpi-value">${fmt(m.views)} <span style="font-size:0.95rem;color:var(--muted)">views</span></div>
      <div class="kpi-sub"><strong>${m.viewsPerDay}</strong> views/día · <strong>${fmt(m.profileViews)}</strong> visitas perfil (${m.profileRate}%) · <strong>${fmt(m.interactions)}</strong> int.</div>
    </div>`;
  }).join('');

  if (lastTt && prevTt) {
    const profDrop = lastTt.profileRate < prevTt.profileRate;
    document.getElementById('s3Alert').innerHTML = `
      <span class="insight-icon">${profDrop ? '⚠️' : '✅'}</span>
      <div class="insight-text">
        <strong>Lectura comercial en ${lastTt.month}:</strong> ${lastTt.viewsPerDay >= prevTt.viewsPerDay ? 'Subió' : 'Bajó'} el ritmo diario (${lastTt.viewsPerDay} vs ${prevTt.viewsPerDay} views/día)${lastTt.peakDay ? ` con pico de <strong>${fmt(lastTt.peakDay.views)} views el ${lastTt.peakDay.date}</strong>` : ''}.
        ${profDrop
          ? `La tasa de visitas al perfil bajó de <strong>${prevTt.profileRate}%</strong> a <strong>${lastTt.profileRate}%</strong>: conviene reforzar el llamado a la acción hacia el perfil/WhatsApp.`
          : `La conversión a visitas al perfil se mantiene sólida en <strong>${lastTt.profileRate}%</strong>.`}
      </div>`;
  }

  // Slide 4 Facebook Cards
  const fbGrid = document.getElementById('s4FbCards');
  fbGrid.style.gridTemplateColumns = `repeat(${Math.min(4, Math.max(1, A.fbMonths.length))}, 1fr)`;
  fbGrid.innerHTML = A.fbMonths.map(m => {
    const badgeClass = m.isPartial ? 'badge-green' : 'badge-fb';
    return `<div class="card">
      <div class="card-title">${m.month} (${m.count} posts) <span class="badge ${badgeClass}">${m.isPartial ? 'En curso' : 'Completo'}</span></div>
      <div class="kpi-value">${fmt(m.views)} <span style="font-size:0.95rem;color:var(--muted)">views</span></div>
      <div class="kpi-sub"><strong>${m.avgViews}</strong> views/post · <strong>${fmt(m.interactions)}</strong> int. (${m.er}% ER) · <strong>${fmt(m.clicks)}</strong> clics</div>
    </div>`;
  }).join('');

  // Slide 5 Formats Cards
  const fmtGrid = document.getElementById('s5FormatCards');
  fmtGrid.style.gridTemplateColumns = `repeat(${Math.min(3, Math.max(1, A.fbFormats.length))}, 1fr)`;
  fmtGrid.innerHTML = A.fbFormats.map((f, i) => {
    const badgeClass = i === 0 ? 'badge-green' : (f.interactions === 0 ? 'badge-fb' : 'badge-amber');
    const tag = i === 0 ? 'Ganador' : (f.interactions === 0 ? 'Sin retorno' : 'Secundario');
    return `<div class="card" style="${i === 0 ? 'border-color:rgba(16,185,129,0.35);' : ''}">
      <div class="card-title">${f.type} (${f.count} posts) <span class="badge ${badgeClass}">${tag}</span></div>
      <div class="kpi-value">${f.avgViews} <span style="font-size:0.95rem;color:var(--muted)">views/post</span></div>
      <div class="kpi-sub"><strong>${f.avgInt}</strong> int./post (${f.er}% ER) · <strong>${f.avgClicks}</strong> clics/post. Total: ${fmt(f.views)} views.</div>
    </div>`;
  }).join('');

  // Slide 6 Table & Filters
  const filterBar = document.getElementById('formatFilters');
  const types = ['ALL', ...A.fbFormats.map(f => f.type)];
  filterBar.innerHTML = types.map((t, i) => {
    const count = t === 'ALL' ? A.fbPosts.length : A.fbPosts.filter(p => p.type === t).length;
    const label = t === 'ALL' ? 'Todos' : t;
    return `<button class="nav-pill ${i === 0 ? 'active' : ''}" data-filter="${t}">${label} (${count})</button>`;
  }).join('');
  renderTable('ALL');

  // Slide 7 Dynamic Summary
  if (A.topPost) {
    document.getElementById('s7Summary').innerHTML = `
      <span class="insight-icon">✅</span>
      <div class="insight-text">
        <strong>Resumen para aprobación:</strong> Se acumularon <strong>${fmt(T.totalViews)} visualizaciones</strong> y <strong>${fmt(T.commercialSignals)} señales comerciales</strong>.
        La publicación líder fue <em>"${A.topPost.title.slice(0, 60)}..."</em> (${fmt(A.topPost.views)} views, ${A.topPost.interactions} int., ${A.topPost.clicks} clics).
        Priorizaremos <strong>${topFmt ? topFmt.type : 'Videos'} cortos</strong> y llamados a la acción directos a WhatsApp.
      </div>`;
  }

  renderCharts();
}

function renderTable(filter) {
  const tbody = document.getElementById('fbTableBody');
  const sorted = [...currentState.analytics.fbPosts].sort((a, b) => (b.interactions * 10 + b.views) - (a.interactions * 10 + a.views));
  const rows = filter === 'ALL' ? sorted : sorted.filter(p => p.type === filter);
  tbody.innerHTML = rows.map(p => {
    const badgeClass = p.type === 'Videos' ? 'badge-green' : p.type === 'Fotos' ? 'badge-amber' : 'badge-fb';
    return `<tr>
      <td style="white-space:nowrap;color:var(--muted);">${p.date}</td>
      <td><span class="badge ${badgeClass}">${p.type}${p.duration ? ` (${p.duration}s)` : ''}</span></td>
      <td style="max-width:360px;">${p.title}</td>
      <td class="num">${fmt(p.views)}</td>
      <td class="num">${fmt(p.viewers)}</td>
      <td class="num" style="color:${p.interactions > 0 ? '#34d399' : 'var(--muted)'}">${p.interactions}</td>
      <td class="num">${p.shares}</td>
      <td class="num" style="color:${p.clicks > 0 ? '#fbbf24' : 'var(--muted)'}">${p.clicks}</td>
      <td class="num">${p.avgSec > 0 ? p.avgSec + 's' : '—'}</td>
    </tr>`;
  }).join('');
}

function renderCharts() {
  destroyCharts();
  if (!window.Chart) return;
  const A = currentState.analytics;
  const T = A.totals;

  Chart.defaults.color = '#9ca3af';
  Chart.defaults.borderColor = 'rgba(255,255,255,0.07)';
  Chart.defaults.font.family = "'Plus Jakarta Sans', system-ui, sans-serif";

  currentState.charts.s1 = new Chart(document.getElementById('chartS1Mix'), {
    type: 'doughnut',
    data: {
      labels: [`TikTok (${fmt(T.ttViews)} views)`, `Facebook (${fmt(T.fbViews)} views)`],
      datasets: [{ data: [T.ttViews, T.fbViews], backgroundColor: ['#06b6d4', '#3b82f6'], borderWidth: 0, hoverOffset: 6 }]
    },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: '66%',
      plugins: { legend: { position: 'bottom', labels: { padding: 16, color: '#e5e7eb', font: { size: 13, weight: 600 } } } }
    }
  });

  currentState.charts.s2 = new Chart(document.getElementById('chartS2Rates'), {
    type: 'bar',
    data: {
      labels: ['Tasa de Interacción (Int / Views)', 'Tasa Comercial (Perfil o Clics / Views)'],
      datasets: [
        { label: 'TikTok', data: [T.ttEngagementRate, T.ttProfileRate], backgroundColor: '#06b6d4', borderRadius: 6 },
        { label: 'Facebook', data: [T.fbEngagementRate, T.fbClickRate], backgroundColor: '#3b82f6', borderRadius: 6 }
      ]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { position: 'top', labels: { color: '#e5e7eb' } } },
      scales: { y: { beginAtZero: true, ticks: { callback: v => v + '%' } } }
    }
  });

  currentState.charts.s3Daily = new Chart(document.getElementById('chartS3Daily'), {
    type: 'line',
    data: {
      labels: A.ttDaily.map(d => d.label || d.date),
      datasets: [{
        label: 'Visualizaciones diarias',
        data: A.ttDaily.map(d => d.views),
        borderColor: '#06b6d4', backgroundColor: 'rgba(6, 182, 212, 0.14)',
        fill: true, tension: 0.3, pointRadius: 2, pointHoverRadius: 6
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { x: { ticks: { maxTicksLimit: 10 } }, y: { beginAtZero: true } }
    }
  });

  currentState.charts.s3Avg = new Chart(document.getElementById('chartS3Avg'), {
    type: 'bar',
    data: {
      labels: A.ttMonths.map(m => m.isPartial ? `${m.month} (${m.days}d)` : m.month),
      datasets: [{
        label: 'Promedio Views/Día',
        data: A.ttMonths.map(m => m.viewsPerDay),
        backgroundColor: A.ttMonths.map((m, i) => m.isPartial ? '#10b981' : (i === 0 ? '#06b6d4' : '#3b82f6')),
        borderRadius: 8
      }]
    },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } }
  });

  currentState.charts.s4Fb = new Chart(document.getElementById('chartS4Fb'), {
    type: 'bar',
    data: {
      labels: A.fbMonths.map(m => `${m.month} (${m.count} posts)`),
      datasets: [
        { label: 'Visualizaciones Totales', data: A.fbMonths.map(m => m.views), backgroundColor: '#3b82f6', borderRadius: 6 },
        { label: 'Promedio Views / Post', data: A.fbMonths.map(m => m.avgViews), backgroundColor: '#06b6d4', borderRadius: 6 },
        { label: 'Interacciones x10 (escala)', data: A.fbMonths.map(m => m.interactions * 10), backgroundColor: '#10b981', borderRadius: 6 }
      ]
    },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'top', labels: { color: '#e5e7eb' } } }, scales: { y: { beginAtZero: true } } }
  });

  currentState.charts.s5Fmt = new Chart(document.getElementById('chartS5Formats'), {
    type: 'bar',
    data: {
      labels: A.fbFormats.map(f => `${f.type} (${f.count})`),
      datasets: [
        { label: 'Promedio Views / Post', data: A.fbFormats.map(f => f.avgViews), backgroundColor: '#3b82f6', borderRadius: 6 },
        { label: 'Interacciones / Post (x10)', data: A.fbFormats.map(f => Number((f.avgInt * 10).toFixed(1))), backgroundColor: '#10b981', borderRadius: 6 },
        { label: 'Clics / Post (x10)', data: A.fbFormats.map(f => Number((f.avgClicks * 10).toFixed(1))), backgroundColor: '#f59e0b', borderRadius: 6 }
      ]
    },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'top', labels: { color: '#e5e7eb' } } }, scales: { y: { beginAtZero: true } } }
  });
}

function setupNavigation() {
  const slides = Array.from(document.querySelectorAll('.slide'));
  const navPillsEl = document.getElementById('navPills');
  const mobileSelect = document.getElementById('mobileSelect');
  const counterEl = document.getElementById('slideCounter');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');

  navPillsEl.innerHTML = '';
  mobileSelect.innerHTML = '';

  slides.forEach((s, i) => {
    const label = `${i + 1}. ${s.dataset.title}`;
    const btn = document.createElement('button');
    btn.className = 'nav-pill' + (i === 0 ? ' active' : '');
    btn.textContent = label;
    btn.onclick = () => goTo(i);
    navPillsEl.appendChild(btn);

    const opt = document.createElement('option');
    opt.value = i;
    opt.textContent = label;
    mobileSelect.appendChild(opt);
  });

  function goTo(idx) {
    currentState.currentSlide = Math.max(0, Math.min(slides.length - 1, idx));
    slides.forEach((s, i) => s.classList.toggle('active', i === currentState.currentSlide));
    Array.from(navPillsEl.children).forEach((p, i) => p.classList.toggle('active', i === currentState.currentSlide));
    mobileSelect.value = currentState.currentSlide;
    counterEl.textContent = `${currentState.currentSlide + 1} / ${slides.length}`;
    prevBtn.disabled = currentState.currentSlide === 0;
    nextBtn.disabled = currentState.currentSlide === slides.length - 1;
  }

  prevBtn.onclick = () => goTo(currentState.currentSlide - 1);
  nextBtn.onclick = () => goTo(currentState.currentSlide + 1);
  mobileSelect.onchange = (e) => goTo(Number(e.target.value));

  document.addEventListener('keydown', (e) => {
    if (document.getElementById('uploadModal').classList.contains('open')) return;
    if (e.key === 'ArrowRight') goTo(currentState.currentSlide + 1);
    if (e.key === 'ArrowLeft') goTo(currentState.currentSlide - 1);
  });

  document.getElementById('formatFilters').addEventListener('click', (e) => {
    if (!e.target.dataset.filter) return;
    Array.from(e.currentTarget.children).forEach(b => b.classList.remove('active'));
    e.target.classList.add('active');
    renderTable(e.target.dataset.filter);
  });

  goTo(0);
}

function setupUploader() {
  const modal = document.getElementById('uploadModal');
  const openBtn = document.getElementById('openUploadBtn');
  const closeBtn = document.getElementById('closeModalBtn');
  const dropzone = document.getElementById('dropzone');
  const fileInput = document.getElementById('fileInput');
  const fileListEl = document.getElementById('fileList');
  const processBtn = document.getElementById('processFilesBtn');
  const clearBtn = document.getElementById('clearFilesBtn');
  const statusEl = document.getElementById('uploadStatus');

  const openModal = () => modal.classList.add('open');
  const closeModal = () => modal.classList.remove('open');

  openBtn.onclick = openModal;
  closeBtn.onclick = closeModal;
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

  function addFiles(files) {
    for (const f of files) {
      if (!currentState.queuedFiles.some(q => q.name === f.name && q.size === f.size)) {
        currentState.queuedFiles.push(f);
      }
    }
    renderFileList();
  }

  function renderFileList() {
    if (!currentState.queuedFiles.length) {
      fileListEl.innerHTML = '';
      processBtn.disabled = true;
      return;
    }
    processBtn.disabled = false;
    fileListEl.innerHTML = currentState.queuedFiles.map((f, idx) => {
      const ext = f.name.split('.').pop().toLowerCase();
      const badge = ext === 'csv' ? '<span class="badge badge-fb">CSV</span>' : '<span class="badge badge-tt">XLSX</span>';
      return `<div class="file-item">
        <span class="file-name">${badge} ${f.name}</span>
        <button class="btn" style="padding:3px 8px;font-size:0.75rem;" data-remove="${idx}">✕</button>
      </div>`;
    }).join('');
  }

  fileListEl.addEventListener('click', (e) => {
    if (e.target.dataset.remove !== undefined) {
      currentState.queuedFiles.splice(Number(e.target.dataset.remove), 1);
      renderFileList();
    }
  });

  clearBtn.onclick = () => {
    currentState.queuedFiles = [];
    statusEl.textContent = '';
    renderFileList();
  };

  dropzone.onclick = () => fileInput.click();
  fileInput.onchange = (e) => { addFiles(e.target.files); fileInput.value = ''; };

  dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('dragover'); });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
    addFiles(e.dataTransfer.files);
  });

  processBtn.onclick = async () => {
    try {
      processBtn.disabled = true;
      processBtn.textContent = 'Procesando...';
      statusEl.textContent = '';
      const { ttDaily, fbPosts, report } = await parseUploadedFiles(currentState.queuedFiles);

      if (!ttDaily.length && !fbPosts.length) {
        statusEl.innerHTML = '<span style="color:#f87171;">No se reconocieron archivos válidos de Facebook (.csv) o TikTok (.xlsx).</span>';
        return;
      }

      currentState.raw = { ttDaily, fbPosts };
      currentState.analytics = computeAnalytics(ttDaily, fbPosts);
      renderAll();

      statusEl.innerHTML = `<span style="color:#34d399;">✓ Listo: ${report.fbFiles} archivos FB (${fbPosts.length} posts únicos) y ${report.ttFiles} archivos TikTok (${ttDaily.length} días únicos).</span>`;
      setTimeout(() => closeModal(), 900);
    } catch (err) {
      statusEl.innerHTML = `<span style="color:#f87171;">Error al procesar: ${err.message}</span>`;
    } finally {
      processBtn.disabled = false;
      processBtn.textContent = 'Generar Informe';
    }
  };
}

document.addEventListener('DOMContentLoaded', () => {
  setupNavigation();
  setupUploader();
  renderAll();
});
