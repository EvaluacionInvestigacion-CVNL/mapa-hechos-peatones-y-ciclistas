# Mapa de hechos de tránsito con peatones y ciclistas afectados — Nuevo León 2025

## Fuente de datos

Los datos provienen del portal de datos abiertos de OCISEVI Nuevo León
(Observatorio Ciudadano de Seguridad Vial), correspondientes al año 2025:

https://ocisevi.org.mx/ocisevi-nl/datos-abiertos

## Metodología

1. **Descarga**: se obtuvo la base de datos abierta de hechos de tránsito de
   OCISEVI NL correspondiente a 2025.

2. **Selección de columnas**: de la base original se conservaron únicamente las
   columnas de interés: coordenadas del hecho, metadatos generales (fecha, hora,
   municipio, calle, colonia, entre calles, tipo de hecho, condición de clima) y
   los datos de personas afectadas (peatones lesionados/fallecidos y vehículos
   involucrados, incluyendo lesionados y fallecidos por cada uno).

3. **Filtro de hechos relevantes**: se conservaron únicamente los registros que
   cumplían al menos una de estas condiciones:
   - Hubo uno o más peatones lesionados, **o**
   - Hubo uno o más peatones fallecidos, **o**
   - Estuvo involucrada al menos una bicicleta, identificada porque el código
     de vehículo correspondiente a "bicicleta" (código 6) aparece en alguno de
     los tres campos de vehículo del registro.

4. **Exportación**: el resultado de este filtro se exportó a un archivo CSV, que
   es la base de datos que alimenta el mapa.

## Clasificación y colores del mapa

Cada hecho se clasifica según a quién afectó, y se representa con un color
distinto en el mapa:

- 🔵 **Azul**: hubo peatón(es) afectado(s) y no estuvo involucrada ninguna bicicleta.
- 🟢 **Verde**: estuvo involucrada una bicicleta y no hubo peatón afectado.
- 🟣 **Morado**: hubo peatón afectado y además estuvo involucrada una bicicleta
  en el mismo hecho.

## Visualización

Un mapa interactivo en el que cada punto representa un hecho de tránsito ocurrido
en 2025 en alguno de los municipios del área metropolitana de Monterrey (Apodaca,
García, San Pedro Garza García, General Escobedo, Guadalupe, Juárez, Monterrey,
Pesquería, San Nicolás de los Garza, Santa Catarina y Santiago).

El mapa permite filtrar los hechos por tipo de usuario afectado (peatones,
ciclistas o ambos) y por municipio, y muestra un contador con el total de hechos según los filtros aplicados. Al hacer clic sobre un punto se despliega el
detalle del hecho: tipo de hecho, fecha, hora de reporte, ubicación (municipio,
colonia, calle y entre calles), peatones lesionados y fallecidos, y el tipo de
vehículo(s) involucrado(s) con sus respectivos lesionados y fallecidos.
