/**
 * parsers.js
 * Lectura y normalización de exportaciones de Meta Business Suite (.csv) y TikTok Studio (.xlsx).
 * Incluye detección automática por columnas y deduplicación por ID / Fecha.
 */

const MONTHS_ES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
];

const MONTHS_SHORT = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

export function parseSpanishDate(dateStr) {
  if (!dateStr) return null;
  const clean = String(dateStr).trim().toLowerCase();
  const match = clean.match(/^(\d{1,2})\s+de\s+([a-záéíóú]+)(?:\s+de\s+(\d{4}))?$/i);
  if (match) {
    const day = Number(match[1]);
    const monthIdx = MONTHS_ES.indexOf(match[2]);
    if (monthIdx >= 0) {
      return {
        day,
        monthIdx,
        monthName: MONTHS_ES[monthIdx].charAt(0).toUpperCase() + MONTHS_ES[monthIdx].slice(1),
        monthShort: MONTHS_SHORT[monthIdx],
        key: `${day} de ${MONTHS_ES[monthIdx]}`,
        label: `${day} ${MONTHS_SHORT[monthIdx]}`
      };
    }
  }
  return null;
}

function parseFacebookDate(pubTime) {
  if (!pubTime) return null;
  const [datePart] = String(pubTime).trim().split(' ');
  const parts = datePart.split('/');
  if (parts.length !== 3) return null;
  const mm = Number(parts[0]);
  const dd = Number(parts[1]);
  const yyyy = Number(parts[2]);
  if (!mm || !dd || !yyyy || mm < 1 || mm > 12) return null;
  const monthIdx = mm - 1;
  return {
    day: dd,
    monthIdx,
    year: yyyy,
    monthKey: `${yyyy}-${String(mm).padStart(2, '0')}`,
    monthName: MONTHS_ES[monthIdx].charAt(0).toUpperCase() + MONTHS_ES[monthIdx].slice(1),
    monthShort: MONTHS_SHORT[monthIdx],
    formatted: `${String(dd).padStart(2, '0')}/${String(mm).padStart(2, '0')}/${yyyy}`,
    timestamp: new Date(yyyy, monthIdx, dd).getTime()
  };
}

function parseCsvFile(file) {
  return new Promise((resolve, reject) => {
    if (!window.Papa) {
      reject(new Error('PapaParse no está cargado.'));
      return;
    }
    window.Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => resolve(results.data || []),
      error: (err) => reject(err)
    });
  });
}

async function parseXlsxFile(file) {
  if (!window.XLSX) {
    throw new Error('SheetJS (XLSX) no está cargado.');
  }
  const buffer = await file.arrayBuffer();
  const wb = window.XLSX.read(buffer, { type: 'array' });
  const sheetName = wb.SheetNames.includes('Overview') ? 'Overview' : wb.SheetNames[0];
  const sheet = wb.Sheets[sheetName];
  return window.XLSX.utils.sheet_to_json(sheet, { defval: 0 });
}

export async function parseUploadedFiles(files) {
  const fbMap = new Map();
  const ttMap = new Map();
  const report = { fbFiles: 0, ttFiles: 0, unknownFiles: [] };

  for (const file of files) {
    const ext = file.name.split('.').pop().toLowerCase();

    if (ext === 'csv') {
      const rows = await parseCsvFile(file);
      const isFb = rows.length > 0 && ('Identificador de la publicación' in rows[0] || 'Hora de publicación' in rows[0]);
      if (!isFb) {
        report.unknownFiles.push(file.name);
        continue;
      }
      report.fbFiles++;
      for (const p of rows) {
        const id = String(p['Identificador de la publicación'] || '').trim();
        const parsedDate = parseFacebookDate(p['Hora de publicación']);
        if (!id || !parsedDate) continue;

        const rawTitle = String(p['Título'] || p['Descripción'] || '').replace(/\s+/g, ' ').trim();
        const views = Number(p['Visualizaciones']) || 0;
        const existing = fbMap.get(id);
        if (!existing || views >= existing.views) {
          fbMap.set(id, {
            id,
            date: parsedDate.formatted,
            monthKey: parsedDate.monthKey,
            month: parsedDate.monthName,
            monthIdx: parsedDate.monthIdx,
            year: parsedDate.year,
            timestamp: parsedDate.timestamp,
            type: p['Tipo de publicación'] || 'Otro',
            duration: Number(p['Duración (segundos)']) || 0,
            views,
            viewers: Number(p['Espectadores']) || 0,
            organicViews: Number(p['Visualizaciones de Publicaciones orgánicas']) || 0,
            paidViews: Number(p['Visualizaciones de Publicaciones promocionadas']) || 0,
            interactions: Number(p['Reacciones, comentarios y veces que se compartió']) || 0,
            reactions: Number(p['Reacciones']) || 0,
            comments: Number(p['Comentarios']) || 0,
            shares: Number(p['Veces que se compartió']) || 0,
            clicks: Number(p['Total de clics']) || 0,
            linkClicks: Number(p['Clics en el enlace']) || 0,
            avgSec: Number((Number(p['Segundos en promedio reproducidos']) || 0).toFixed(1)),
            title: rawTitle.length > 85 ? rawTitle.slice(0, 82) + '...' : (rawTitle || '(Sin descripción)')
          });
        }
      }
    } else if (ext === 'xlsx' || ext === 'xls') {
      const rows = await parseXlsxFile(file);
      const isTt = rows.length > 0 && ('Date' in rows[0] && 'Video Views' in rows[0]);
      if (!isTt) {
        report.unknownFiles.push(file.name);
        continue;
      }
      report.ttFiles++;
      for (const r of rows) {
        const d = parseSpanishDate(r['Date']);
        if (!d) continue;
        const views = Number(r['Video Views']) || 0;
        const existing = ttMap.get(d.key);
        if (!existing || views >= existing.views) {
          ttMap.set(d.key, {
            date: d.key,
            label: d.label,
            day: d.day,
            monthIdx: d.monthIdx,
            monthName: d.monthName,
            month: d.monthShort,
            views,
            profileViews: Number(r['Profile Views']) || 0,
            likes: Number(r['Likes']) || 0,
            comments: Number(r['Comments']) || 0,
            shares: Number(r['Shares']) || 0
          });
        }
      }
    } else {
      report.unknownFiles.push(file.name);
    }
  }

  // Ordenar cronológicamente (maneja cruce de año ej. Oct-Dic -> Ene)
  const ttDaily = Array.from(ttMap.values());
  const hasLateYear = ttDaily.some(d => d.monthIdx >= 9);
  const hasEarlyYear = ttDaily.some(d => d.monthIdx <= 2);
  ttDaily.sort((a, b) => {
    const am = (hasLateYear && hasEarlyYear && a.monthIdx <= 2) ? a.monthIdx + 12 : a.monthIdx;
    const bm = (hasLateYear && hasEarlyYear && b.monthIdx <= 2) ? b.monthIdx + 12 : b.monthIdx;
    if (am !== bm) return am - bm;
    return a.day - b.day;
  });

  // Si hay un día suelto del mes previo (ej. 30 de septiembre en acumulado oct-dic), lo filtramos si solo tiene 1 día y no hay datos FB de ese mes
  const fbPosts = Array.from(fbMap.values()).sort((a, b) => b.timestamp - a.timestamp);

  return { ttDaily, fbPosts, report };
}
