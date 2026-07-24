(function () {
  'use strict';

  // Configuración y constantes
  const CSV_PATH = 'data/hechos_peatones_ciclistas.csv';

  const MUNICIPIOS = {
    '6': 'Apodaca',
    '18': 'García',
    '19': 'San Pedro Garza García',
    '21': 'General Escobedo',
    '26': 'Guadalupe',
    '31': 'Juárez',
    '39': 'Monterrey',
    '41': 'Pesquería',
    '46': 'San Nicolás de los Garza',
    '48': 'Santa Catarina',
    '49': 'Santiago',
  };

  const VEHICLE_FIELDS = ['VEHICULO CODIFICADO', 'VEHICULO CODIFICADO 2', 'VEHICULO CODIFICADO 3'];

  const BICYCLE_CODE = '6';

  const VEHICULO_TIPOS = {
    '1': 'Automóvil',
    '2': 'Camioneta',
    '3': 'Camión urbano',
    '4': 'Trailer',
    '5': 'Motocicleta',
    '6': 'Bicicleta',
    '7': 'Otro',
  };

  const SENTINEL_VALUES = new Set(['99', 'SD', '', 'NA', 'N/A']);

  const CATEGORY_META = {
    peaton: { label: 'Peatón', color: '#2563eb', className: 'marker-pin--peaton' },
    ciclista: { label: 'Ciclista', color: '#16a34a', className: 'marker-pin--ciclista' },
    ambos: { label: 'Ambos', color: '#9333ea', className: 'marker-pin--ambos' },
  };

  // Utilidades
  function isSentinel(value) {
    if (value === null || value === undefined) return true;
    return SENTINEL_VALUES.has(String(value).trim().toUpperCase());
  }

  // Devuelve el texto listo para mostrar. */
  function cleanText(value, fallback) {
    const defaultFallback = fallback === undefined ? 'Sin dato' : fallback;
    return isSentinel(value) ? defaultFallback : String(value).trim();
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Extrae { lat, lon } de Referencia. //
  function parseReferencia(value) {
    if (isSentinel(value)) return null;

    const match = String(value)
      .trim()
      .match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
    if (!match) return null;

    const lat = parseFloat(match[1]);
    const lon = parseFloat(match[2]);
    if (Number.isNaN(lat) || Number.isNaN(lon)) return null;
    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return null;

    return { lat, lon };
  }

  function formatFecha(dia, mes, anio) {
    const d = String(dia).padStart(2, '0');
    const m = String(mes).padStart(2, '0');
    return `${d}/${m}/${anio}`;
  }

  // Normaliza Hora de reporte
  function formatHora(value) {
    if (isSentinel(value)) return 'Sin dato';

    const trimmed = String(value).trim();
    if (/^\d{1,2}:\d{2}$/.test(trimmed)) return trimmed;

    const num = parseFloat(trimmed);
    if (!Number.isNaN(num) && num >= 0 && num < 2) {
      const totalMinutes = Math.round(num * 24 * 60) % (24 * 60);
      const hh = Math.floor(totalMinutes / 60);
      const mm = totalMinutes % 60;
      return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    }

    return trimmed;
  }

  function municipioNombre(codigo) {
    const key = String(codigo).trim();
    return MUNICIPIOS[key] || `Municipio ${key}`;
  }

  function tipoVehiculoLabel(codigo) {
    if (isSentinel(codigo)) return 'No aplica';
    const key = String(codigo).trim();
    const nombre = VEHICULO_TIPOS[key] || `Código ${key}`;
    return `${nombre} (${key})`;
  }

  function hasPeaton(row) {
    const lesionados = parseInt(row['Total de lesionados PEAT'], 10) || 0;
    const fallecidos = parseInt(row['Total de fallecidos PEAT'], 10) || 0;
    return lesionados > 0 || fallecidos > 0;
  }

  function hasCiclista(row) {
    return VEHICLE_FIELDS.some((field) => String(row[field] || '').trim() === BICYCLE_CODE);
  }

  // Clasifica un hecho según el afectado.
  function classifyHecho(row) {
    const peaton = hasPeaton(row);
    const ciclista = hasCiclista(row);
    if (peaton && ciclista) return 'ambos';
    if (peaton) return 'peaton';
    if (ciclista) return 'ciclista';
    return null;
  }

  // Construcción de marcadores
  function createIcon(category) {
    const meta = CATEGORY_META[category];
    return L.divIcon({
      className: `marker-pin ${meta.className}`,
      iconSize: [18, 18],
      iconAnchor: [9, 18],
      popupAnchor: [0, -18],
    });
  }

  function buildPopupContent(row, categoria) {
    const fecha = formatFecha(row['Día'], row['Mes'], row['Año']);
    const hora = formatHora(row['Hora de reporte']);
    const municipio = municipioNombre(row['MUNICIPIO']);

    const entreCalles = [row['Entre Calles'], row['Entre Calles.1']]
      .map((v) => (isSentinel(v) ? null : String(v).trim()))
      .filter(Boolean)
      .join(' y ');

    const lesionadosPeat = parseInt(row['Total de lesionados PEAT'], 10) || 0;
    const fallecidosPeat = parseInt(row['Total de fallecidos PEAT'], 10) || 0;

    const vehiculos = [
      { codigo: row['VEHICULO CODIFICADO'], lesionado: row['Lesionado'], fallecido: row['Fallecido'] },
      { codigo: row['VEHICULO CODIFICADO 2'], lesionado: row['Lesionado 2'], fallecido: row['Fallecido 2'] },
      { codigo: row['VEHICULO CODIFICADO 3'], lesionado: row['Lesionado 3'], fallecido: row['Fallecido 3'] },
    ];

    const fields = [
      ['Tipo de hecho', cleanText(row['Tipo de Hecho de Tránsito'])],
      ['Fecha', fecha],
      ['Hora de reporte', hora],
      ['Municipio', municipio],
      ['Colonia', cleanText(row['Colonia'])],
      ['Calle', cleanText(row['Calle'])],
      ['Entre calles', entreCalles || 'Sin dato'],
      ['Lesionados peatones', String(lesionadosPeat)],
      ['Fallecidos peatones', String(fallecidosPeat)],
    ];

    vehiculos.forEach((v, i) => {
      const n = i + 1;
      fields.push([`Vehículo ${n}`, tipoVehiculoLabel(v.codigo)]);
      fields.push([`Lesionados vehículo ${n}`, String(parseInt(v.lesionado, 10) || 0)]);
      fields.push([`Fallecidos vehículo ${n}`, String(parseInt(v.fallecido, 10) || 0)]);
    });

    const rowsHtml = fields
      .map(
        ([label, value]) => `
        <tr>
          <td class="field-label">${escapeHtml(label)}</td>
          <td class="field-value">${escapeHtml(value)}</td>
        </tr>`
      )
      .join('');

    return `
      <div class="popup-content">
        <h3>${escapeHtml(CATEGORY_META[categoria].label)} · ${escapeHtml(cleanText(row['Tipo de Hecho de Tránsito']))}</h3>
        <table>${rowsHtml}</table>
      </div>
    `;
  }

  function buildMarkerRecords(rows) {
    const records = [];

    rows.forEach((row) => {
      const coords = parseReferencia(row['Referencia']);
      if (!coords) return;

      const categoria = classifyHecho(row);
      if (!categoria) return;

      records.push({
        lat: coords.lat,
        lon: coords.lon,
        categoria,
        municipioCodigo: String(row['MUNICIPIO']).trim(),
        popupHtml: buildPopupContent(row, categoria),
      });
    });

    return records;
  }

  // Aplicación (mapa, filtros, contador)
  function initMap() {
    const map = L.map('map', { zoomControl: true });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    return map;
  }

  function populateMunicipioFilter(selectEl, records) {
    const codigosPresentes = Array.from(new Set(records.map((r) => r.municipioCodigo)));

    const opciones = codigosPresentes
      .map((codigo) => ({ codigo, nombre: municipioNombre(codigo) }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));

    opciones.forEach(({ codigo, nombre }) => {
      const option = document.createElement('option');
      option.value = codigo;
      option.textContent = nombre;
      selectEl.appendChild(option);
    });
  }

  function main() {
    const map = initMap();
    const clusterGroup = L.markerClusterGroup({
      showCoverageOnHover: false,
      spiderfyOnMaxZoom: true,
    });
    map.addLayer(clusterGroup);

    const loadingEl = document.getElementById('loading-indicator');
    const counterEl = document.getElementById('counter-value');
    const municipioSelect = document.getElementById('filter-municipio');
    const checkboxes = {
      peaton: document.getElementById('filter-peaton'),
      ciclista: document.getElementById('filter-ciclista'),
      ambos: document.getElementById('filter-ambos'),
    };

    let markerRecords = [];
    let boundsFitted = false;

    function applyFilters() {
      const municipioSeleccionado = municipioSelect.value;
      const categoriasActivas = new Set(
        Object.keys(checkboxes).filter((key) => checkboxes[key].checked)
      );

      clusterGroup.clearLayers();

      let visibles = 0;
      const markersToAdd = [];

      markerRecords.forEach((record) => {
        const pasaMunicipio = municipioSeleccionado === 'todos' || record.municipioCodigo === municipioSeleccionado;
        const pasaCategoria = categoriasActivas.has(record.categoria);

        if (pasaMunicipio && pasaCategoria) {
          markersToAdd.push(record.marker);
          visibles += 1;
        }
      });

      clusterGroup.addLayers(markersToAdd);
      counterEl.textContent = visibles.toLocaleString('es-MX');
    }

    Papa.parse(CSV_PATH, {
      download: true,
      header: true,
      skipEmptyLines: true,
      complete: function (results) {
        const records = buildMarkerRecords(results.data);

        records.forEach((record) => {
          const marker = L.marker([record.lat, record.lon], {
            icon: createIcon(record.categoria),
          });
          marker.bindPopup(record.popupHtml);
          record.marker = marker;
        });

        markerRecords = records;

        populateMunicipioFilter(municipioSelect, records);
        applyFilters();

        if (!boundsFitted && records.length > 0) {
          const bounds = L.latLngBounds(records.map((r) => [r.lat, r.lon]));
          map.fitBounds(bounds, { padding: [30, 30] });
          boundsFitted = true;
        }

        loadingEl.classList.add('hidden');
      },
      error: function (err) {
        console.error('Error al leer el CSV:', err);
        loadingEl.textContent = 'Error al cargar los datos. Revisa la consola.';
      },
    });

    municipioSelect.addEventListener('change', applyFilters);
    Object.values(checkboxes).forEach((checkbox) => checkbox.addEventListener('change', applyFilters));
  }

  document.addEventListener('DOMContentLoaded', main);
})();
