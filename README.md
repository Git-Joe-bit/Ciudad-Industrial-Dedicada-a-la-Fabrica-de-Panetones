# Ciudad Panetonera Alpina — Simulador 3D Interactivo

![Vista general de Ciudad Panetonera Alpina](./captures/vista_general_metropoli.png)

![Three.js](https://img.shields.io/badge/Three.js-0.180.0-black?logo=three.js)
![JavaScript](https://img.shields.io/badge/JavaScript-ES%20Modules-F7DF1E?logo=javascript&logoColor=black)
![HTML5](https://img.shields.io/badge/HTML5-CSS3-E34F26?logo=html5&logoColor=white)
![WebGL2](https://img.shields.io/badge/WebGL2-GPU%20Accelerated-0B7285)
![Arquitectura](https://img.shields.io/badge/Arquitectura-POO%20pura-15803d)
![Bundler](https://img.shields.io/badge/Build-Sin%20bundlers-475569)
![Servidor](https://img.shields.io/badge/Servidor%20local-Python%203-3776AB?logo=python&logoColor=white)

Simulador 3D interactivo desarrollado para el curso de **Computación Gráfica** que recrea una metrópoli industrial y navideña dedicada a la producción de panetones, ubicada en las alturas de los Andes (**3,850 m s.n.m.**) sobre un mar de niebla y un mar congelado con icebergs.

Todo el proyecto está construido con **HTML5, CSS3 y JavaScript modular (ES Modules) sobre Three.js puro (`0.180.0`)** siguiendo una arquitectura **Orientada a Objetos (POO)**, sin frameworks ni bundlers (`npm` no es necesario).

---

## Tabla de contenidos

1. [Resumen del mundo 3D](#1-resumen-del-mundo-3d)
2. [Galería visual](#2-galería-visual)
3. [Funcionalidades interactivas](#3-funcionalidades-interactivas)
4. [Cómo ejecutar el proyecto](#4-cómo-ejecutar-el-proyecto)
5. [Controles y atajos](#5-controles-y-atajos)
6. [Arquitectura técnica y diagrama](#6-arquitectura-técnica-y-diagrama)
7. [Estructura del repositorio](#7-estructura-del-repositorio)
8. [Técnicas de Computación Gráfica aplicadas](#8-técnicas-de-computación-gráfica-aplicadas)
9. [GPU, rendimiento y optimizaciones](#9-gpu-rendimiento-y-optimizaciones)
10. [Guía rápida para extender o modificar el mundo](#10-guía-rápida-para-extender-o-modificar-el-mundo)
11. [Verificación y depuración](#11-verificación-y-depuración)
12. [Documentos académicos y recursos](#12-documentos-académicos-y-recursos)

---

## 1. Resumen del mundo 3D

| Categoría | Cantidad / Detalle |
| :--- | :--- |
| **Terreno alpino** | Mapa de `5,200 × 5,200` unidades (`~1 u = 1 m`) con **42 mesetas** a distintas altitudes (`24–74 m`), **16 picos interiores**, cordillera exterior, **mar congelado** con icebergs y mar de niebla regulable |
| **Complejos industriales** | **49 fábricas explorables**: **14 Mega-Fábricas** (incluida *Ciudadela Suprema Titán* y *Megamegafábrica Corona*), **17 Medianas** y **18 Pequeñas** |
| **Villa y cabañas** | **75 cabañas de troncos** amobladas, fogatas encendidas, faroles y bastones de caramelo luminosos |
| **Landmarks monumentales** | Gran Rueda de la Fortuna (*Estrella de los Andes*), Torre Corporativa con relojes y panetón giratorio, 4 torres de refrigeración hiperboloides con vapor, 3 globos de nieve gigantes, torre gigante de panetones y arcos triunfales |
| **Identidad panetonera** | Cajas reales con las **3 marcas incluidas** (*Amalie*, *D'Anafria* y *Gloria*) en cintas, reservas, exhibiciones y pedestal central |
| **Decoración navideña** | Gran árbol central `.glb`, árboles navideños escaneados `.glb`, pinos alpinos instanciados, cajas de regalo 3D `.glb`, pista de patinaje con patinadores, kioscos, muñecos de nieve, renos luminosos, coronas y guirnaldas |
| **Transporte y agentes** | **Trineo de Santa** con 6 renos volando sobre las montañas, **3 trenes navideños** con túneles, **18 camiones terrestres** con portales ocultos, **5 líneas de teleféricos** abordables y **26 robots trabajadores** |
| **Interiores y jugabilidad** | **11 interiores visitables con propósito**, **6 NPCs guía** animados, **5 misiones cortas**, **12 Cajas Doradas** escondidas, **Minijuego de Control de Calidad** y **Ruta Exclusiva del Espectador** (`12` paradas) |
| **Atmósfera y sonido** | Ciclo día / atardecer / noche, estrellas, **aurora boreal** (shader GLSL), nieve regulable, fuegos artificiales, **Espectáculo sincronizado `00:00`**, música navideña en bucle y **audio espacial 3D** |

---

## 2. Galería visual

| Panorama y horizonte nocturno | Atractivos monumentales |
| :---: | :---: |
| ![Panorama general de la ciudad](./captures/siguiente_nivel_panorama.png) | ![Gran Rueda de la Fortuna](./captures/atractivos_monumentales_noria.png) |
| ![Torre faro nocturna](./captures/torre_faro_horizonte_nocturno.png) | ![Torres hiperbólicas industriales](./captures/colosos_industriales_torres.png) |

| Interiores y Palacio de Exhibición | Plaza navideña y Ruta del Espectador |
| :---: | :---: |
| ![Interior Mega-Fábrica 1](./captures/siguiente_nivel_interior_mega1.png) | ![Plaza, figuras de luz y regalos](./captures/plaza_figuras_luz_regalos.png) |
| ![Palacio de Exhibición nocturno](./captures/palacio_exhibicion_nocturno.png) | ![Expreso Panorámico Real](./captures/siguiente_nivel_ruta_espectador.png) |

| Gameplay, NPCs, Show `00:00` y diagnóstico GPU |
| :---: |
| ![Diálogo con NPC Maestro Alfredo](./captures/extra_npc_dialogo.png) |
| ![Minijuego de Control de Calidad](./captures/extra_minijuego_calidad.png) |
| ![Espectáculo nocturno 00:00](./captures/extra_show_medianoche.png) |
| ![Indicador real de GPU en el HUD](./captures/verify_gpu_badge.png) |

---

## 3. Funcionalidades interactivas

- **Doble modo de exploración (`F`):**
  - **Modo Dios:** vuelo libre 360° con inercia, elevación/descenso y órbita cómoda para inspeccionar toda la metrópoli.
  - **Modo Turista:** cámara en primera persona con colisiones sólidas, pisos superiores, rampas, puentes caminables, salto, interacción con tecla **`E`** y abordaje de teleféricos.
- **Ruta Exclusiva del Espectador (`R` — *Expreso Panorámico Real*):** cabina panorámica de cristal con **12 paradas**, 3 ángulos de cámara (`Cabina`, `Atrás`, `Lateral`), pausa y selector de velocidad.
- **11 Interiores con Propósito (`U`):** directorio de teletransporte interior y **tablero de producción en vivo** (panetones/min, nivel de harina en silos, lotes especiales y producción total). Cada sala cuenta con señalización interior y consolas interactivas `[E]` que afectan el estado de la ciudad.
- **6 NPCs con diálogos y 5 misiones cortas (`📜 0/5`):**
  - *Maestro Alfredo* (Panadería Piloto) → abre el minijuego de Control de Calidad (`qc_pass`).
  - *Jefa Elena* (Silos y Molienda) → recarga harina al 100% (`flour_refill`).
  - *Ing. Mateo* (Subestación Eléctrica) → activa overclock luminoso al 135% (`power_boost`).
  - *Maestra Clara* (Chocolatería y Confitería) → activa Lote Especial de Navidad (`special_batch`).
  - *Técnico Bruno* (Taller de Robótica) → activa Turbo en los 26 robots (`robot_turbo`).
  - *Directora Lucía* (Palacio de Exhibición) → guía hacia la ruta panorámica y el Show de Medianoche.
- **Minijuego de Control de Calidad (`J`):** aprueba panetones dorados/estrella (`A` / `←`) y descarta crudos/quemados (`D` / `→`) con meta `0/8`, racha, 3 vidas, temporizador y recompensas (estrella, misión completada, fuegos artificiales y fanfarria).
- **Mini-misión de 12 Cajas Doradas (`🎁 0/12`):** dispersas en edificios clave; se recogen en Modo Turista con **`E`**.
- **Espectáculo Sincronizado de Medianoche (`O` o automático a las `00:00`):** durante `12 s` hace pulsar el Bloom (~120 BPM), acelera la Gran Noria y la corona giratoria de la torre (`2.8×`), lanza salvas sincronizadas de fuegos artificiales y reproduce fanfarria.
- **Audio ambiental y espacial 3D (`P`):** banda sonora navideña en bucle (`assets/audio/musica_ambiente_navidad.m4a`) combinada con efectos Web Audio API atenuados por distancia (zumbido industrial, silbato del tren, crepitar de fogatas, campanas y detonaciones).
- **Herramientas visuales:** Tour Guiado narrado (`G`), vista de interiores sin techos (`I`), nieve ON/OFF (`V`), intensidad de nieve y densidad de niebla por deslizador, presets de clima (`Suave` / `Normal` / `Ventisca`, `N`), pausa del ciclo solar (`T`), Bloom (`B`), modo malla (`M`), Modo Fluido (`L`), minimapa radar 2D en tiempo real e **indicador real de GPU**.

---

## 4. Cómo ejecutar el proyecto

### Requisitos
- **Python 3** disponible en `PATH`.
- Navegador moderno con soporte **WebGL2** (Chrome, Edge, Firefox).
- **Conexión a internet** al cargar (para resolver `three@0.180.0` desde `cdn.jsdelivr.net` vía `importmap`).
- **No requiere `npm`, `node` ni compilación.**

### Opción A — Windows (recomendada)
Haz doble clic en:
- **[`iniciar_y_abrir_proyecto.bat`](./iniciar_y_abrir_proyecto.bat):** detiene cualquier proceso previo en el puerto `8055`, enciende el servidor local sin caché y abre automáticamente `http://localhost:8055/`.
- **[`solo_encender_servidor.bat`](./solo_encender_servidor.bat):** solo libera el puerto `8055` e inicia el servidor para abrir el enlace manualmente.

> Para detener el servidor basta con cerrar la ventana de consola o pulsar `Ctrl + C`.

### Opción B — Multiplataforma (terminal)
```bash
python server/servidor_local_nocache.py --port 8055 --open
```
En macOS/Linux si `python` no apunta a Python 3, usa `python3`.

> **¿Por qué se necesita servidor local?** Los ES Modules (`type="module"`), los modelos `.glb`, las texturas y el audio requieren servirse por `http://` (no funcionan abriendo `index.html` con `file://` debido a restricciones CORS).

---

## 5. Controles y atajos

### Navegación 3D
| Modo | Controles |
| :--- | :--- |
| **Modo Dios (`F`)** | `WASD` / Flechas moverse · `Espacio` / `Q` subir · `C` / `Ctrl` bajar · `Shift` acelerar · Arrastrar clic para girar la vista |
| **Modo Turista (`F`)** | `WASD` / Flechas caminar · `Shift` correr · `Espacio` saltar · **`E`** interactuar / abordar teleférico · Doble clic activa *Pointer Lock* |

### Atajos de teclado
| Tecla | Acción |
| :---: | :--- |
| `1` – `9` | Vistas rápidas de cámara (`8`: Ciudadela Titán, `9`: seguir Trineo de Santa) |
| `F` | Alternar **Modo Dios / Modo Turista** |
| `E` | Interactuar con NPCs, consolas interiores, kioscos, cajas doradas y teleféricos |
| `R` | Abordar / salir de la **Ruta Exclusiva del Espectador** |
| `U` | Abrir / cerrar el **Directorio de Interiores y Tablero de Producción** |
| `I` | Abrir / cerrar techos para ver **Interiores y reservas** |
| `J` | Abrir / cerrar el **Minijuego de Control de Calidad** (`A`/`←` aprobar, `D`/`→` descartar) |
| `O` | Lanzar el **Espectáculo Nocturno de Medianoche (`00:00`)** |
| `P` | Silenciar / reactivar **música ambiental y audio espacial 3D** |
| `V` / `N` | Activar nieve cayendo / cambiar intensidad (`Suave`, `Normal`, `Ventisca`) |
| `G` | Iniciar / detener el **Tour Guiado** |
| `K` | Lanzar **fuegos artificiales** |
| `B` / `M` | Alternar **Bloom nocturno** / modo **Malla (wireframe)** |
| `L` | Activar **Modo Fluido** (sin sombras ni post-procesado, `pixelRatio = 1`) |
| `T` | Pausar / reanudar ciclo Día / Noche |

---

## 6. Arquitectura técnica y diagrama

La aplicación sigue una separación limpia por capas dentro de `js/` (**43 módulos ES**), orquestada desde `AlpineFactoryApp` (`js/main.js`) y parametrizada centralmente por `WorldConfig`:

```mermaid
flowchart TD
    HTML["index.html (importmap Three.js 0.180.0 + HUD)"] --> MAIN["AlpineFactoryApp (js/main.js)"]
    CFG["WorldConfig.js"] --> MAIN
    TEX["TextureFactory.js"] --> MAT["MaterialManager.js"]
    MAT --> MAIN
    ML["ModelLoader.js (GLTFLoader + PBR)"] --> MAIN

    MAIN --> CORE["Core: SceneManager · CameraManager · EnvironmentManager · LightPoolManager"]
    MAIN --> WORLD["World: TerrainBuilder · CollisionWorld · BridgesAndRoads · WorldPopulator · Atmosphere · Fireworks · SkyClouds"]
    MAIN --> OBJ["Objects: 49 Fábricas · 75 Cabañas · Landmarks · Navidad · Trenes · Camiones · Teleféricos · Trineo · Robots"]
    MAIN --> EXP["Experiencia: SpectatorPanoramicLine · InteriorDirector · NpcGuideSystem · QualityControlGame · GoldenBoxMission"]
    MAIN --> AUDIO["Audio & Show: AmbientAudio · SoundEffectsManager · MidnightShowManager"]
    MAIN --> OPT["SceneOptimizer.js (mergeGeometries)"]
    MAIN --> UI["MinimapHud.js + styles/main.css"]

    CORE --> GPU["WebGL2 Renderer + GPU Info + UnrealBloomPass"]
```

### Ciclo por frame (`_animate`)
1. Calcula `dt` acotado (`≤ 0.1 s`) y actualiza atmósfera/sol/niebla y fuerza dinámica del Bloom según `nightFactor`.
2. Actualiza terreno, fábricas, cintas, patio, teleféricos, decoraciones, landmarks, cabañas, trenes, trineo, camiones, estación, robots, partículas, fuegos, misión, interiores, NPCs, show `00:00`, ruta panorámica, audio espacial y nubes.
3. Resuelve cámara activa (Ruta Espectador / Tour Guiado / `CameraManager`), pool de luces dinámicas e indicador contextual `[E]`.
4. Renderiza vía `SceneManager.render(camera)` (directo de día / `EffectComposer` con Bloom de noche).
5. Refresca minimapa (`~15 Hz`), tablero económico (`2 Hz`), reloj y estadísticas HUD (`2 Hz`).

---

## 7. Estructura del repositorio

```text
PROYECTO FINAL/
├── index.html                           # Punto de entrada, importmap Three.js y paneles HUD
├── iniciar_y_abrir_proyecto.bat         # Libera puerto 8055, inicia servidor y abre navegador
├── solo_encender_servidor.bat           # Libera puerto 8055 e inicia solo el servidor
├── README.md                            # Documentación principal para GitHub
├── Propuesta Fabrica de Panetones.docx  # Documento académico de propuesta
├── Propuesta Fabrica de Panetones.pdf   # Versión PDF de la propuesta
│
├── server/
│   └── servidor_local_nocache.py        # Servidor HTTP local sin caché + tipos MIME (.js/.glb/.m4a)
│
├── styles/
│   └── main.css                         # Diseño Glassmorphism del HUD, drawer, NPCs, minijuego y radar
│
├── captures/                            # 15 capturas de pantalla verificadas del entorno 3D
│
├── assets/
│   ├── audio/
│   │   └── musica_ambiente_navidad.m4a
│   ├── textures/
│   │   ├── caja_paneton_amalie.png      # Plantilla real 6 caras (Amalie)
│   │   ├── caja_paneton_danafria.png    # Plantilla real 6 caras (D'Anafria)
│   │   ├── caja_paneton_gloria.png      # Plantilla real 6 caras (Gloria)
│   │   └── corteza_tronco.jpg           # Textura real de corteza
│   └── models/
│       ├── arbol_central_navidad.glb
│       ├── arbol_navidad_escaneado_opt.glb
│       ├── pino_alpino_instanciado.glb
│       ├── regalos_navidad_set.glb
│       └── fuentes/                     # Respaldos originales de alta densidad
│           ├── arbol_escaneado_original.glb
│           └── pino_original_alta_densidad.glb
│
└── js/                                  # 43 módulos ES (arquitectura POO)
    ├── main.js                          # Orquestador principal (expone window.ALPINE_APP)
    ├── config/
    │   └── WorldConfig.js               # Configuración centralizada de todo el mundo
    ├── core/
    │   ├── AmbientAudio.js
    │   ├── CameraManager.js
    │   ├── EnvironmentManager.js
    │   ├── GuidedTour.js
    │   ├── LightPoolManager.js
    │   ├── MidnightShowManager.js
    │   ├── SceneManager.js
    │   └── SoundEffectsManager.js
    ├── materials/
    │   ├── MaterialManager.js
    │   └── TextureFactory.js
    ├── utils/
    │   ├── ModelLoader.js
    │   └── SceneOptimizer.js
    ├── ui/
    │   └── MinimapHud.js
    ├── world/
    │   ├── AtmosphereEffects.js
    │   ├── BridgesAndRoads.js
    │   ├── CollisionWorld.js
    │   ├── FireworksShow.js
    │   ├── SkyClouds.js
    │   ├── TerrainBuilder.js
    │   └── WorldPopulator.js
    └── objects/
        ├── AlpineRailway.js
        ├── CableCarSystem.js
        ├── CargoTruck.js
        ├── ChristmasDecorations.js
        ├── ContainerYard.js
        ├── ConveyorSystem.js
        ├── GoldenBoxMission.js
        ├── InteriorDirector.js
        ├── LogCabinsAndVillage.js
        ├── MediumFactories.js
        ├── MegaFactories.js
        ├── NpcGuideSystem.js
        ├── PineTreeDecorated.js
        ├── QualityControlGame.js
        ├── SantaSleighSystem.js
        ├── SkylineLandmarks.js
        ├── SmallFactories.js
        ├── SpectatorPanoramicLine.js
        ├── TruckFuelStation.js
        ├── WinterPlazaDecor.js
        └── WorkerRobot.js
```

---

## 8. Técnicas de Computación Gráfica aplicadas

- **Renderizado PBR (`MeshStandardMaterial`)** con metales, rugosidad diferenciada y materiales emisivos sincronizados al ciclo día/noche (`MaterialManager.setNightFactor`).
- **Shaders GLSL personalizados (`ShaderMaterial`):**
  - Domo atmosférico degradado (día, atardecer y noche).
  - Cortina animada de **Aurora Boreal** con ondas superpuestas y mezcla aditiva (`AdditiveBlending`).
- **Texturado híbrido:** imágenes reales recortadas por caras (cajas de panetón y corteza) combinadas con texturas procedurales `CanvasTexture` (nieve, mar congelado, ladrillo, remolques, letreros interiores) con filtrado anisotrópico adaptativo.
- **Modelos 3D externos (`.glb`)** cargados con `GLTFLoader` y plugin propio de compatibilidad para la extensión **`KHR_materials_pbrSpecularGlossiness`** en Three.js r180+.
- **Instanciación (`InstancedMesh`)** para bosque de pinos, árboles escaneados, regalos y elementos repetitivos.
- **Post-procesado (`EffectComposer`):** `UnrealBloomPass` a **media resolución** (`width/2 × height/2`) + `OutputPass` y `ACESFilmicToneMapping`. Se omite automáticamente de día y en Modo Fluido.
- **Iluminación optimizada:** `HemisphereLight`, `DirectionalLight` móvil que sigue el foco de cámara (`1024×1024`, `BasicShadowMap`) y **`LightPoolManager`** con solo 4 `PointLight` recicladas hacia los puntos cálidos más cercanos.
- **Sistema de colisiones y físicas básicas (`CollisionWorld`):** cajas AABB con deslizamiento lateral, plataformas/pisos horizontales, rampas/puentes inclinados e interactuables por radio.
- **Prevención de árboles flotantes:** verificación contra la altura interpolada de la malla del terreno (`getMeshHeightAt`), varianza de pendiente y exclusión de picos interiores.
- **Audio espacial procedural:** síntesis Web Audio API atenuada por distancia al tren, fábricas y fogatas, sin archivos de SFX adicionales.

---

## 9. GPU, rendimiento y optimizaciones

El proyecto solicita explícitamente la GPU de alto rendimiento mediante:

```js
new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
    stencil: false
});
```

### Diagnóstico GPU integrado
- `SceneManager.getGpuInfo()` consulta `WEBGL_debug_renderer_info` y muestra en el HUD el adaptador real (ej. `GPU: Intel Iris Xe Graphics · WebGL2`), API, tamaño máximo de textura y anisotropía aplicada (`4×` en GPU / `1×` en software).
- Si el navegador cae a renderizado por software/CPU (`SwiftShader`, `llvmpipe`, `Basic Render Driver`), el badge cambia a ámbar y muestra un aviso sugiriendo activar aceleración hardware o pulsar **`L`** (*Modo Fluido*).
- Incluye recuperación ante `webglcontextlost` / `webglcontextrestored`.

### Medición de referencia registrada
En pruebas locales con **Chrome** sobre **Intel(R) Iris(R) Xe Graphics (WebGL2)**:
- `isSoftware: false` · `maxTextureSize: 16384px` · `maxAnisotropy: 16×` (aplicada `4×`) · `stencil: false`
- Vista panorámica completa (sin Modo Fluido): **~`12–17 FPS`**, **`~5.48M △`** (incluyendo pase de sombras) y **`~8,212 draw calls`** (el cuello de botella principal son las mallas móviles/excluidas de fusión en `MegaFactories`, `TruckTraffic`, `MediumFactories` y `RobotFleet`).

> **Consejo para laptops con doble GPU (Intel + NVIDIA/AMD):** en Windows ve a *Configuración → Sistema → Pantalla → Gráficos*, agrega tu navegador y selecciona **Alto rendimiento**. Dentro de la app también puedes pulsar **`L`** (*Modo Fluido*) para maximizar los FPS.

### Optimizaciones ya implementadas
- **Fusión estática (`SceneOptimizer.mergeStaticGroup` / `mergeMeshArray`)** por material para fábricas, cabañas, puentes, landmarks, plaza, decoraciones, patio, teleférico, tren, estación e interiores.
- **Modelos `.glb` optimizados** para uso instanciado (manteniendo los originales en `assets/models/fuentes/`).
- **Bloom a media resolución** omitido de día y en Modo Fluido.
- **Precomputación de vectores de audio espacial** sin asignaciones de memoria por frame.
- **Actualización desacoplada de UI** (radar ~`15 Hz`, métricas/economía `2 Hz`).

---

## 10. Guía rápida para extender o modificar el mundo

| Qué deseas hacer | Dónde editar |
| :--- | :--- |
| Agregar una **meseta** o un **pico interior** | `js/config/WorldConfig.js` → `this.terrain.plateaus` / `this.terrain.interiorMountains` |
| Agregar una **fábrica** (Mega / Mediana / Pequeña) | `js/config/WorldConfig.js` → `this.megaFactories` / `this.mediumFactories.extras` / `this.smallFactories.extras` |
| Agregar **cabañas**, **fogatas** o **cajas doradas** | `js/config/WorldConfig.js` → `this.cabins` / `this.campfires` / `this.goldenBoxes` |
| Agregar una **vista rápida** de cámara | `WorldConfig.js` (`this.cameras.presets`) + botón `<button class="cam-btn" data-cam="...">` en `index.html` |
| Cambiar **música ambiental** | Reemplazar `assets/audio/musica_ambiente_navidad.m4a` o ajustar ruta/volumen en `js/main.js` |
| Cambiar o añadir **texturas / cajas de panetón** | `assets/textures/` → registrar en `TextureFactory.js` y `MaterialManager.js` |
| Añadir un **modelo `.glb`** | Guardar en `assets/models/` y cargar con `this.modelLoader.load("./assets/models/...")` (usar `InstancedMesh` si se repite) |
| Añadir un **interior visitable con consola `[E]`** | `js/objects/InteriorDirector.js` → `this.destinations` |
| Añadir un **NPC guía / misión** | `js/objects/NpcGuideSystem.js` → `this._specs` (y actualizar el total inicial de `#questBadge` en `index.html`) |
| Ajustar **clima, nieve, hora inicial o Bloom** | `js/config/WorldConfig.js` → `this.atmosphere` |

> **Regla importante:** si agregas una pieza **móvil, animada o desmontable** (como un techo que se oculta con **`I`**), márcala con `mesh.userData.noMerge = true` o agrégala al `excludeSet` de `_optimizeStaticScene()` en `js/main.js` para que `SceneOptimizer` no la fusione. Al editar JS/CSS, actualiza el query string `?v=19` en `index.html` (y en los `import` modificados de `main.js`) para evitar caché en navegadores.

---

## 11. Verificación y depuración

- **Comprobar sintaxis JS de cualquier módulo:**
  ```powershell
  node --check "js/main.js"
  ```
- **Inspección en vivo desde la consola del navegador (`F12`):**
  ```js
  window.ALPINE_APP.sceneManager.getGpuInfo();         // GPU real, WebGL2 y anisotropía
  window.ALPINE_APP.sceneManager.getRenderStats();     // Triángulos y draw calls actuales
  window.ALPINE_APP.cameraManager.camera.position;     // Coordenadas (x, y, z) exactas actuales
  window.ALPINE_APP.interiorDirector.state;            // Economía viva de la ciudad
  ```
- **Estado verificado:**
  - Los **43 archivos `.js`** pasan `node --check` sin errores.
  - La prueba automatizada en Chrome headless sobre `http://localhost:8055/` confirmó `READY: true`, detección real de GPU, HUD sin recortes y **0 errores de consola / JS** (solo el `404` estándar de `favicon.ico`).

---

## 12. Documentos académicos y recursos

- [Propuesta Fabrica de Panetones.docx](./Propuesta%20Fabrica%20de%20Panetones.docx)
- [Propuesta Fabrica de Panetones.pdf](./Propuesta%20Fabrica%20de%20Panetones.pdf)
- **Motor 3D:** [Three.js v0.180.0](https://threejs.org/) (vía jsDelivr CDN)
- **Modelos y texturas reales:** organizados en [`assets/`](./assets/) (incluyendo respaldos de alta densidad en `assets/models/fuentes/`)
- **Capturas de evidencia:** disponibles en [`captures/`](./captures/)
