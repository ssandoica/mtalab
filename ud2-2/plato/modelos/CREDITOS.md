# Modelos 3D del plató

Todos son de Poly Haven (https://polyhaven.com) con licencia CC0 (dominio público): se pueden usar,
modificar y redistribuir sin pedir permiso ni poner crédito. Se deja el crédito por cortesía.
Versión glTF 1K, sin modificar.

| Carpeta | Modelo | Autor | Página |
|---|---|---|---|
| marble_bust_01 | Marble Bust 01 | Rico Cilliers | https://polyhaven.com/a/marble_bust_01 |
| lion_head | Lion Head | Tina | https://polyhaven.com/a/lion_head |

marble_bust_01 lo descargó Sergio de polyhaven.com. El león sale de la copia CC0 de
github.com/zuujis-cc0/polyhaven-models-decor-and-art; su SHA-256 coincide con el manifiesto de esa copia,
y el .bin del busto de mármol es idéntico byte a byte al descargado de Poly Haven.

## Modelos de Grab3D (CC0)
Descargados por Sergio de Grab3D (https://grab3d.com/models/creatures/), versión «Light» (400k triángulos, texturas 1K),
licencia CC0 1.0 indicada en la página de descarga («$0 · CC0»). Reducidos para la web con gltf-transform 4.5
(weld, simplify, texturas en WebP 1024 px). La forma general se conserva; el detalle fino es menor que en el original.

| Carpeta | Modelo | Página | Triángulos tras reducir |
|---|---|---|---|
| mothman | Mothman | https://grab3d.com/models/creatures/mothman/ | ≈ 50 000 |
| mammoth | Woolly Mammoth | https://grab3d.com/models/creatures/mammoth/ | ≈ 50 000 |
| velociraptor | Velociraptor | https://grab3d.com/models/creatures/velociraptor/ | ≈ 52 000 |

## Personas: Microsoft Rocketbox (licencia MIT)
Carpeta `personas/`. Ocho avatares de la Microsoft Rocketbox Avatar Library (https://github.com/microsoft/Microsoft-Rocketbox),
publicada por Microsoft con licencia MIT desde diciembre de 2020 (copia de la licencia en `personas/LICENCIA-Rocketbox-MIT.md`,
que hay que conservar junto a los archivos). La MIT permite usar, modificar y redistribuir con el aviso de copyright.
Copyright (c) 2020 Microsoft.

Conversión hecha por Claude: FBX de la carpeta `Export/` de cada avatar → GLB con three.js 0.170 (FBXLoader y GLTFExporter),
materiales PBR (color y normal a 1024 px en JPEG; pelo y pestañas con transparencia a 512 px en PNG), escala en metros.
Se conserva el esqueleto para colocar la postura (de pie o sentado) al cargar. Mallas de 6 700 a 9 300 triángulos.

| Archivo | Avatar original | Carpeta en el repositorio | Altura |
|---|---|---|---|
| Business_Female_01.glb | Business_Female_01 | Assets/Avatars/Professions | 1,74 m |
| Business_Female_02.glb | Business_Female_02 | Assets/Avatars/Professions | 1,73 m |
| Business_Male_01.glb | Business_Male_01 | Assets/Avatars/Professions | 1,81 m |
| Business_Male_02.glb | Business_Male_02 | Assets/Avatars/Professions | 1,82 m |
| Female_Adult_01.glb | Female_Adult_01 | Assets/Avatars/Adults | 1,74 m |
| Female_Adult_04.glb | Female_Adult_04 | Assets/Avatars/Adults | 1,77 m |
| Male_Adult_08.glb | Male_Adult_08 | Assets/Avatars/Adults | 1,83 m |
| Male_Adult_12.glb | Male_Adult_12 | Assets/Avatars/Adults | 1,81 m |
