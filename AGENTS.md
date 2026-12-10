# AGENTS.md — Guía para Agentes de IA y Desarrolladores

Este archivo define el contexto, convenciones, estructura y reglas técnicas para trabajar en el proyecto **CompuMax — Analítica & Reportes de Redes Sociales**.

---

## 1. Propósito del Proyecto

Transformar exportaciones mensuales de **Meta Business Suite (Facebook `.csv`)** y **TikTok Studio (`.xlsx`)** en una presentación ejecutiva web con **enfoque comercial** (alcance, interacción, visitas al perfil, clics y retorno por formato), desplegable de forma estática en **GitHub Pages**.

---

## 2. Arquitectura y Convenciones

- **Despliegue estático sin backend:** Todo debe funcionar en el navegador (`index.html` en raíz) o mediante scripts locales de soporte, sin requerir servidor ni base de datos.
- **Privacidad de datos:** Los archivos crudos en `data/raw/` (`.csv` y `.xlsx`) **nunca** deben subirse a GitHub. El archivo `.gitignore` bloquea `*.csv`, `*.xlsx`, `*.xls` y `data/raw/**/*` manteniendo solo `.gitkeep`.
- **No romper GitHub Pages:** `index.html` debe permanecer en la raíz del repositorio (`/`). Los respaldos históricos van en `docs/`.
- **Librerías Frontend permitidas (vía CDN):**
  - `Chart.js` (`4.4.x`) para visualización de datos.
  - `SheetJS (xlsx)` para lectura de `.xlsx` en el navegador (próxima fase).
  - `PapaParse` para lectura robusta de `.csv` con saltos de línea multilínea en el navegador (próxima fase).

---

## 3. Esquema de Datos Esperado

### Facebook (`data/raw/facebook/*.csv`)
Exportación de publicaciones de Meta Business Suite (UTF-8, RFC-4180 con saltos de línea dentro de descripciones):
- `Identificador de la publicación` (clave única para deduplicación)
- `Hora de publicación` (`MM/DD/YYYY HH:mm`)
- `Tipo de publicación` (`Videos`, `Fotos`, `Enlaces`, etc.)
- `Duración (segundos)`
- `Visualizaciones`, `Espectadores`
- `Visualizaciones de Publicaciones orgánicas`, `Visualizaciones de Publicaciones promocionadas`
- `Reacciones, comentarios y veces que se compartió`, `Reacciones`, `Comentarios`, `Veces que se compartió`
- `Total de clics`, `Clics en el enlace`, `Clics de otro tipo`
- `Segundos en promedio reproducidos`

### TikTok (`data/raw/tiktok/*.xlsx`)
Libro Excel con hoja `Overview` y métricas diarias:
- `Date` (ej. `"1 de octubre"`, `"30 de noviembre"`, `"1 de diciembre"` — clave única para deduplicación)
- `Video Views`
- `Profile Views`
- `Likes`, `Comments`, `Shares`

---

## 4. Reglas de Cálculo y Negocio

1. **Deduplicación obligatoria:** Si se cargan archivos mensuales junto con acumulados, deduplicar por `Identificador de la publicación` (FB) y `Date` (TikTok).
2. **Comparación justa del mes en curso:** Cuando el último mes tiene menos de 28 días, reportar siempre el **ritmo diario promedio** (`views / días`) junto al acumulado.
3. **Enfoque comercial:** Priorizar métricas de intención (`Profile Views` en TikTok, `Total de clics` y `Clics en el enlace` en Facebook) y rendimiento por formato (`Videos` vs `Fotos` vs `Enlaces`).
4. **Idioma:** Todo el código visible al usuario, etiquetas, gráficos y documentación deben estar en **español**.

---

## 5. Flujo de Trabajo Git

- Rama principal y de despliegue: `main`.
- Antes de hacer `git push`, verificar con `git status` que no se incluya ningún `.csv` o `.xlsx`.
