# CompuMax — Analítica & Reportes de Redes Sociales

Aplicación web estática e interactiva para analizar, visualizar y presentar el rendimiento comercial de **CompuMax** en **Facebook (Meta Business Suite)** y **TikTok (TikTok Studio)**.

🌐 **Presentación en vivo (GitHub Pages):**  
[https://bryanllulluna98.github.io/compumax-reporte-redes/](https://bryanllulluna98.github.io/compumax-reporte-redes/)

---

## 📁 Estructura del Proyecto

```text
├── index.html                  # Presentación web activa (desplegada en GitHub Pages)
├── README.md                   # Documentación principal del proyecto
├── AGENTS.md                   # Reglas, arquitectura y contexto para agentes de IA
├── .gitignore                  # Protege archivos crudos (.csv / .xlsx) para no subirlos
├── data/
│   └── raw/
│       ├── facebook/           # Exportaciones CSV de Meta Business Suite (uso local)
│       └── tiktok/             # Exportaciones XLSX de TikTok Studio (uso local)
├── docs/
│   └── Presentacion_Redes_CompuMax_2026.html  # Respaldo histórico del reporte Oct–Dic 2026
└── src/
    ├── css/                    # Estilos modulares (próxima fase: Generador Web)
    └── js/                     # Lógica de parsing, deduplicación y gráficos (próxima fase)
```

---

## 📊 Qué incluye el reporte actual (Oct – Dic 2026)

1. **Resumen Ejecutivo:** KPIs globales 100% orgánicos (visualizaciones, interacciones, señales comerciales y ritmo de diciembre).
2. **Embudo Comercial:** Comparativa de conversión desde visualización hasta interacción y visita al perfil / clic.
3. **Evolución TikTok:** Serie diaria de 69 días + ritmo diario promedio mensual.
4. **Evolución Facebook:** Volumen de publicaciones vs. alcance promedio e interacciones.
5. **Análisis por Formato (Facebook):** Videos vs. Fotos vs. Enlaces.
6. **Top Contenido:** Tabla interactiva y filtrable de todas las publicaciones.
7. **Plan de Acción:** Recomendaciones comerciales concretas para gerencia.

---

## 🚀 Cómo usar la presentación

- **Navegación:** Usa las flechas del teclado (`←` / `→`), los botones **Anterior / Siguiente**, o las pestañas superiores.
- **Exportar a PDF:** Haz clic en el botón **PDF** en la barra superior (`window.print()` con estilos optimizados para impresión).

---

## 🗺️ Roadmap

- [x] Análisis inicial Oct–Dic 2026 y presentación interactiva.
- [x] Despliegue en GitHub Pages (`index.html`).
- [x] Normalización de estructura de carpetas, `README.md` y `AGENTS.md`.
- [x] **Generador Web ("Arrastrar y Soltar"):** Cargar archivos `.csv` de Facebook y `.xlsx` de TikTok directamente en el navegador (`+ Cargar Datos`) con deduplicación automática y diseño 100% responsive.
