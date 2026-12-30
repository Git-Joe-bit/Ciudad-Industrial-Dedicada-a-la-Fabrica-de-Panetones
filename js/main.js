import * as THREE from "three";
import { WorldConfig } from "./config/WorldConfig.js?v=15";
import { TextureFactory } from "./materials/TextureFactory.js?v=19";
import { MaterialManager } from "./materials/MaterialManager.js?v=15";
import { SceneManager } from "./core/SceneManager.js?v=19";
import { CameraManager } from "./core/CameraManager.js";
import { EnvironmentManager } from "./core/EnvironmentManager.js";
import { LightPoolManager } from "./core/LightPoolManager.js";
import { GuidedTour } from "./core/GuidedTour.js";
import { AmbientAudio } from "./core/AmbientAudio.js";
import { TerrainBuilder } from "./world/TerrainBuilder.js";
import { BridgesAndRoads } from "./world/BridgesAndRoads.js";
import { WorldPopulator } from "./world/WorldPopulator.js?v=15";
import { AtmosphereEffects } from "./world/AtmosphereEffects.js";
import { FireworksShow } from "./world/FireworksShow.js";
import { MegaFactories } from "./objects/MegaFactories.js";
import { MediumFactories } from "./objects/MediumFactories.js";
import { SmallFactories } from "./objects/SmallFactories.js";
import { LogCabinsAndVillage } from "./objects/LogCabinsAndVillage.js?v=15";
import { ConveyorSystem } from "./objects/ConveyorSystem.js";
import { ContainerYard } from "./objects/ContainerYard.js";
import { CableCarSystem } from "./objects/CableCarSystem.js";
import { PineTreeDecorated } from "./objects/PineTreeDecorated.js?v=15";
import { TruckTrafficManager } from "./objects/CargoTruck.js";
import { RobotFleetManager } from "./objects/WorkerRobot.js";
import { AlpineRailway } from "./objects/AlpineRailway.js";
import { TruckFuelStation } from "./objects/TruckFuelStation.js";
import { WinterPlazaDecor } from "./objects/WinterPlazaDecor.js?v=15";
import { ChristmasDecorations } from "./objects/ChristmasDecorations.js?v=15";
import { SkylineLandmarks } from "./objects/SkylineLandmarks.js?v=15";
import { GoldenBoxMission } from "./objects/GoldenBoxMission.js";
import { SantaSleighSystem } from "./objects/SantaSleighSystem.js";
import { CollisionWorld } from "./world/CollisionWorld.js";
import { SkyClouds } from "./world/SkyClouds.js";
import { MinimapHud } from "./ui/MinimapHud.js";
import { ModelLoader } from "./utils/ModelLoader.js?v=19";
import { SceneOptimizer } from "./utils/SceneOptimizer.js";
import { SpectatorPanoramicLine } from "./objects/SpectatorPanoramicLine.js";
import { InteriorDirector } from "./objects/InteriorDirector.js";
import { QualityControlGame } from "./objects/QualityControlGame.js";
import { NpcGuideSystem } from "./objects/NpcGuideSystem.js";
import { SoundEffectsManager } from "./core/SoundEffectsManager.js";
import { MidnightShowManager } from "./core/MidnightShowManager.js";

/**
 * Orquestador principal de la Ciudad Panetonera Alpina (POO).
 */
export class AlpineFactoryApp {
    constructor() {
        this.config = new WorldConfig();
        this.textures = new TextureFactory();
        this.materials = new MaterialManager(this.config, this.textures);
        this.modelLoader = new ModelLoader();

        const container = document.getElementById("canvasContainer");
        this.sceneManager = new SceneManager(container, this.config);
        const gpuInfo = this.sceneManager.getGpuInfo();
        this.textures.setMaxAnisotropy(gpuInfo.recommendedAnisotropy);
        this.modelLoader.setMaxAnisotropy(gpuInfo.recommendedAnisotropy);
        this.sceneManager.onContextLost = () => this._showToast("⚠️ Contexto GPU perdido. Intentando recuperar…");
        this.sceneManager.onContextRestored = () => this._showToast("✅ Contexto GPU restaurado.");

        this.cameraManager = new CameraManager(this.sceneManager.getDomElement(), this.config);
        this.sceneManager.initPostProcessing(this.cameraManager.camera);

        this.environment = new EnvironmentManager(
            this.sceneManager.scene,
            this.config,
            this.materials
        );
        this.lightPool = new LightPoolManager(this.sceneManager.scene, 4);

        this.terrain = null;
        this.bridges = null;
        this.factories = null;
        this.mediumFactories = null;
        this.smallFactories = null;
        this.cabins = null;
        this.collisionWorld = null;
        this.clouds = null;
        this.conveyor = null;
        this.yard = null;
        this.cableCar = null;
        this.christmasTree = null;
        this.truckTraffic = null;
        this.robotFleet = null;
        this.railway = null;
        this.santaSleigh = null;
        this.fuelStation = null;
        this.winterPlaza = null;
        this.christmasDecor = null;
        this.skylineLandmarks = null;
        this.spectatorLine = null;
        this.interiorDirector = null;
        this.qcGame = null;
        this.npcSystem = null;
        this.soundFx = null;
        this.midnightShow = null;
        this._bloomPulseMult = 1.0;
        this.goldenMission = null;
        this.fireworks = null;
        this.guidedTour = null;
        this.minimap = null;
        this.populator = null;
        this.atmosphere = null;

        this._lastTime = performance.now();
        this._elapsed = 0;
        this._fpsFrames = 0;
        this._fpsAccum = 0;
        this._currentFps = 60;
        this._minimapAccum = 0;
        this._lastTimeLabel = "";
        this._roofXRay = false;
        this._ecoAccum = 0;
        this._factoryAudioPoints = [];
        this._campfireAudioPoints = [];

        this._ui = this._grabDomElements();
        this._updateGpuBadge();
        this.ambientAudio = new AmbientAudio("./assets/audio/musica_ambiente_navidad.m4a", 0.42);
        this.ambientAudio.init((state) => this._updateMusicButton(state));
        this.soundFx = new SoundEffectsManager();
        this.soundFx.init();
        this._buildWorld();
        this._bindUIEvents();
        this._bindShortcuts();

        if (this.sceneManager.getGpuInfo().isSoftware) {
            this._showToast("⚠️ Usando render por software (CPU). Activa aceleración GPU en tu navegador o pulsa L (Fluido).");
        }

        window.addEventListener("resize", () => this._onResize());
        window.ALPINE_APP = this;

        this._animate = this._animate.bind(this);
        requestAnimationFrame(this._animate);
    }

    _grabDomElements() {
        return {
            statusText: document.getElementById("statusText"),
            statsFps: document.getElementById("statsFps"),
            statsGeo: document.getElementById("statsGeo"),
            statsDraws: document.getElementById("statsDraws"),
            gpuBadge: document.getElementById("gpuBadge"),
            missionBadge: document.getElementById("missionBadge"),
            questBadge: document.getElementById("questBadge"),
            qcGameBtn: document.getElementById("qcGameBtn"),
            midnightShowBtn: document.getElementById("midnightShowBtn"),
            godModeBtn: document.getElementById("godModeBtn"),
            touristModeBtn: document.getElementById("touristModeBtn"),
            snowToggleBtn: document.getElementById("snowToggleBtn"),
            snowIntensitySlider: document.getElementById("snowIntensitySlider"),
            snowIntensityLabel: document.getElementById("snowIntensityLabel"),
            tourBtn: document.getElementById("tourBtn"),
            fireworksBtn: document.getElementById("fireworksBtn"),
            tourBanner: document.getElementById("tourBanner"),
            tourTitle: document.getElementById("tourTitle"),
            tourProgress: document.getElementById("tourProgress"),
            tourCaption: document.getElementById("tourCaption"),
            tourNextBtn: document.getElementById("tourNextBtn"),
            tourStopBtn: document.getElementById("tourStopBtn"),
            minimapCanvas: document.getElementById("minimapCanvas"),
            interactPrompt: document.getElementById("interactPrompt"),
            interactText: document.getElementById("interactText"),
            toastBanner: document.getElementById("toastBanner"),
            camButtons: Array.from(document.querySelectorAll(".cam-btn")),
            weatherBtn: document.getElementById("weatherBtn"),
            cinemaBtn: document.getElementById("cinemaBtn"),
            bloomBtn: document.getElementById("bloomBtn"),
            wireframeBtn: document.getElementById("wireframeBtn"),
            fastModeBtn: document.getElementById("fastModeBtn"),
            xrayRoofBtn: document.getElementById("xrayRoofBtn"),
            musicBtn: document.getElementById("musicBtn"),
            spectatorRouteBtn: document.getElementById("spectatorRouteBtn"),
            interiorDirBtn: document.getElementById("interiorDirBtn"),
            interiorDrawer: document.getElementById("interiorDrawer"),
            closeDrawerBtn: document.getElementById("closeDrawerBtn"),
            interiorList: document.getElementById("interiorList"),
            ecoRate: document.getElementById("ecoRate"),
            ecoFlour: document.getElementById("ecoFlour"),
            ecoBatches: document.getElementById("ecoBatches"),
            ecoTotal: document.getElementById("ecoTotal"),
            spectatorBanner: document.getElementById("spectatorBanner"),
            specTitle: document.getElementById("specTitle"),
            specAlt: document.getElementById("specAlt"),
            specStopBadge: document.getElementById("specStopBadge"),
            specDesc: document.getElementById("specDesc"),
            specProgressFill: document.getElementById("specProgressFill"),
            specPrevBtn: document.getElementById("specPrevBtn"),
            specPauseBtn: document.getElementById("specPauseBtn"),
            specNextBtn: document.getElementById("specNextBtn"),
            specSpeedBtn: document.getElementById("specSpeedBtn"),
            specExitBtn: document.getElementById("specExitBtn"),
            specCamBtns: Array.from(document.querySelectorAll(".spec-cam-btn")),
            fogSlider: document.getElementById("fogSlider"),
            fogDensityLabel: document.getElementById("fogDensityLabel"),
            pauseTimeBtn: document.getElementById("pauseTimeBtn"),
            timeDisplay: document.getElementById("timeDisplay"),
            timeSlider: document.getElementById("timeSlider"),
            presetTimeBtns: Array.from(document.querySelectorAll(".mini-btn"))
        };
    }

    _buildWorld() {
        // 1. Terreno multi-meseta extendido, mar congelado e icebergs + mar de niebla
        this.terrain = new TerrainBuilder(this.config, this.materials, this.textures);
        this.sceneManager.add(this.terrain.build());
        this.collisionWorld = new CollisionWorld(this.terrain);

        // 2. Puentes caminables entre mesetas y carreteras viaducto hacia la niebla
        this.bridges = new BridgesAndRoads(this.config, this.materials, this.terrain, this.collisionWorld);
        this.sceneManager.add(this.bridges.build());
        this.cameraManager.setCollisionWorld(this.collisionWorld);

        // 3. Fábricas enormes (2 pisos), medianas y pequeñas explorables
        this.factories = new MegaFactories(this.config, this.materials, this.collisionWorld, this.lightPool);
        this.sceneManager.add(this.factories.build());

        this.mediumFactories = new MediumFactories(this.config, this.materials, this.collisionWorld, this.lightPool);
        this.sceneManager.add(this.mediumFactories.build());

        this.smallFactories = new SmallFactories(this.config, this.materials, this.collisionWorld, this.lightPool);
        this.sceneManager.add(this.smallFactories.build());

        // 4. Cinta transportadora exterior, patio logístico y estación de carga/peaje
        this.conveyor = new ConveyorSystem(this.config, this.materials);
        this.sceneManager.add(this.conveyor.build());

        this.yard = new ContainerYard(this.config, this.materials);
        this.sceneManager.add(this.yard.build());

        this.fuelStation = new TruckFuelStation(this.config, this.materials, this.collisionWorld, this.lightPool);
        this.sceneManager.add(this.fuelStation.build());

        // 5. Red de teleféricos multi-pilona con abordaje en Modo Turista
        this.cableCar = new CableCarSystem(
            this.config,
            this.materials,
            this.terrain,
            this.collisionWorld,
            () => this._toggleCableCarRide()
        );
        this.sceneManager.add(this.cableCar.build());

        // 6. Gran árbol navideño (modelo 3D), Plazoleta Invernal (pista hielo/kioscos) y Villa de cabañas
        this.christmasTree = new PineTreeDecorated(this.config, this.materials, this.modelLoader);
        this.sceneManager.add(this.christmasTree.build());

        this.winterPlaza = new WinterPlazaDecor(this.config, this.materials, this.collisionWorld);
        this.sceneManager.add(this.winterPlaza.build());

        this.christmasDecor = new ChristmasDecorations(
            this.config,
            this.materials,
            this.terrain,
            this.modelLoader
        );
        this.sceneManager.add(this.christmasDecor.build());

        this.skylineLandmarks = new SkylineLandmarks(
            this.config,
            this.materials,
            this.collisionWorld
        );
        this.sceneManager.add(this.skylineLandmarks.build());

        this.cabins = new LogCabinsAndVillage(this.config, this.materials, this.collisionWorld, this.lightPool);
        this.sceneManager.add(this.cabins.build());

        // 7. Tren Navideño de Montaña, Trineo de Santa con Renos y Camiones realistas
        this.railway = new AlpineRailway(this.config, this.materials, this.terrain, this.collisionWorld);
        this.sceneManager.add(this.railway.build());

        this.santaSleigh = new SantaSleighSystem(this.config, this.materials, this.textures, this.terrain);
        this.sceneManager.add(this.santaSleigh.build());

        this.truckTraffic = new TruckTrafficManager(this.config, this.materials);
        this.sceneManager.add(this.truckTraffic.build());

        // 8. Flota ampliada de robots trabajadores y seguimiento al Trineo
        this.robotFleet = new RobotFleetManager(this.config, this.materials);
        this.sceneManager.add(this.robotFleet.build());
        this.cameraManager.setFollowProvider(() => this.santaSleigh.getSleighWorldPosition());

        // 9. Bosque instanciado (modelo 3D de pino + textura tronco.jpg), rocas, troncos, barandas y nubes altas
        this.populator = new WorldPopulator(this.config, this.materials, this.terrain, this.modelLoader);
        this.sceneManager.add(this.populator.build());

        this.clouds = new SkyClouds();
        this.sceneManager.add(this.clouds.build());

        // 10. Partículas de nieve, humo y fuegos artificiales
        const chimneySources = [
            ...this.factories.getChimneyWorldPositions(),
            ...this.mediumFactories.getChimneyWorldPositions(),
            ...this.cabins.getChimneyWorldPositions()
        ];
        this.atmosphere = new AtmosphereEffects(this.config, this.textures);
        this.sceneManager.add(this.atmosphere.build(chimneySources));

        this.fireworks = new FireworksShow(this.textures);
        this.fireworks.onBurstSound = () => this.soundFx?.playFireworkPop(0.85);
        this.sceneManager.add(this.fireworks.group);

        // 11. Mini-misión de Cajas Doradas + Tour Guiado + Minimapa 2D
        this.goldenMission = new GoldenBoxMission(
            this.config,
            this.collisionWorld,
            (found, total) => {
                if (found > 0) this.soundFx?.playChime(1.22);
                if (this._ui.missionBadge) {
                    this._ui.missionBadge.textContent = `🎁 ${found}/${total}`;
                }
            },
            () => {
                this.soundFx?.playQuestComplete();
                this.fireworks.launchRandomBurst();
                this.fireworks.launchRandomBurst();
            }
        );
        this.sceneManager.add(this.goldenMission.build());

        this.guidedTour = new GuidedTour(this.config, this.cameraManager, {
            onUpdate: (stop, idx, total) => {
                this._ui.tourBanner?.classList.remove("hidden");
                if (this._ui.tourTitle) this._ui.tourTitle.textContent = stop.title;
                if (this._ui.tourProgress) this._ui.tourProgress.textContent = `${idx + 1} / ${total}`;
                if (this._ui.tourCaption) this._ui.tourCaption.textContent = stop.caption;
            },
            onStop: () => {
                this._ui.tourBanner?.classList.add("hidden");
                this._ui.tourBtn?.classList.remove("active");
            }
        });

        // 11b. Ruta Exclusiva del Espectador (Expreso Panorámico Real de Cristal)
        this.spectatorLine = new SpectatorPanoramicLine(
            this.config,
            this.materials,
            this.terrain,
            this.collisionWorld
        );
        this.sceneManager.add(
            this.spectatorLine.build(() => this._startSpectatorRoute())
        );

        // 11c. Director de Interiores con Propósito y Estado de Producción Viva
        this.interiorDirector = new InteriorDirector(
            this.config,
            this.materials,
            this.collisionWorld,
            {
                onFireworks: () => {
                    this.fireworks.launchRandomBurst();
                    this.fireworks.launchRandomBurst();
                },
                onSetFactorySpeed: (mult) => {
                    this.factories.speedMultiplier = mult;
                    this.conveyor.setSpeedMultiplier(mult);
                },
                onSetRobotSpeed: (mult) => {
                    this.robotFleet.setSpeedMultiplier(mult);
                },
                onBoostLights: (boost) => {
                    this.sceneManager.setBloomStrength(
                        this.config.atmosphere.bloom.strength * (boost ? 1.55 : 1.0)
                    );
                }
            }
        );
        this.sceneManager.add(this.interiorDirector.build());
        this._populateInteriorDirectory();

        // 11d. Minijuego Control de Calidad (Panadería), NPCs Guías y Show 00:00
        this.qcGame = new QualityControlGame({
            onSound: (ok) => this.soundFx?.playQualityResult(ok),
            onToast: (msg) => this._showToast(msg),
            onWin: (stars) => {
                this.soundFx?.playQuestComplete();
                this.npcSystem?.completeQuest("qc_pass");
                this.interiorDirector.state.specialBatches++;
                this.fireworks.launchHeroSalvo();
                this._showToast(`⭐ ¡Calidad Suprema! Estrella #${stars} · Fuegos lanzados.`);
            }
        });

        this.midnightShow = new MidnightShowManager({
            onBurst: () => this.fireworks.launchHeroSalvo(),
            onPulseBloom: (mult) => {
                this._bloomPulseMult = mult;
            },
            onSetLandmarksSpeed: (mult) => this.skylineLandmarks?.setSpeedMultiplier(mult),
            onFanfare: () => this.soundFx?.playQuestComplete(),
            onBanner: (msg, active) => {
                this._ui.midnightShowBtn?.classList.toggle("active", active);
                if (active && msg) this._showToast(msg);
            }
        });

        this.npcSystem = new NpcGuideSystem(
            this.config,
            this.materials,
            this.collisionWorld,
            {
                getState: () => this.interiorDirector.state,
                onChime: (p) => this.soundFx?.playChime(p),
                onQuestComplete: () => this.soundFx?.playQuestComplete(),
                onQuestUpdate: (done, total) => {
                    if (this._ui.questBadge) this._ui.questBadge.textContent = `📜 ${done}/${total}`;
                },
                onOpenQC: () => this.qcGame?.start(),
                onRefillFlour: () => {
                    this.interiorDirector.state.flourLevel = 100;
                    this._showToast("🌾 ¡Harina reabastecida al 100%!");
                },
                onBoostPower: () => {
                    this.interiorDirector.state.powerBoost = true;
                    this._bloomPulseMult = 1.45;
                    this._showToast("⚡ ¡Red eléctrica al 135%!");
                },
                onSpecialBatch: () => {
                    this.interiorDirector.state.specialBatches++;
                    this.fireworks.launchRandomBurst();
                    this._showToast("🍫 ¡Lote Especial de Navidad activado!");
                },
                onRobotTurbo: () => {
                    this.interiorDirector.state.robotsTurbo = true;
                    this.robotFleet.setSpeedMultiplier(1.9);
                    this._showToast("🤖 ¡Flota de 26 robots en Turbo!");
                },
                onStartMidnightShow: () => this._triggerMidnightShow()
            }
        );
        this.sceneManager.add(this.npcSystem.build());

        // Precalcular posiciones Vector3 para audio espacial sin asignar memoria por frame
        this._factoryAudioPoints = Object.values(this.config.megaFactories).map(
            (f) => new THREE.Vector3(f.position.x, f.position.y, f.position.z)
        );
        this._campfireAudioPoints = (this.config.campfires || []).map(
            (c) => new THREE.Vector3(c.x, c.y, c.z)
        );

        this.minimap = new MinimapHud(this._ui.minimapCanvas, this.config);

        // 12. Optimización por fusión de geometrías estáticas (reduce miles de draw calls a decenas)
        this._optimizeStaticScene();

        if (this._ui.statusText) {
            const totalFactories =
                Object.keys(this.config.megaFactories).length +
                3 + (this.config.mediumFactories.extras?.length ?? 0) +
                4 + (this.config.smallFactories.extras?.length ?? 0);
            this._ui.statusText.textContent =
                `${this.config.terrain.plateaus.length} mesetas · ${totalFactories} fábricas · ${this.config.cabins.length} cabañas · Trineo, 3 trenes y ${this.truckTraffic.trucks.length} camiones`;
        }
    }

    _optimizeStaticScene() {
        this.factories._roofMeshes = SceneOptimizer.mergeMeshArray(
            this.factories.group,
            this.factories._roofMeshes,
            "MegaRoofs_Merged"
        );
        this.mediumFactories._roofMeshes = SceneOptimizer.mergeMeshArray(
            this.mediumFactories.group,
            this.mediumFactories._roofMeshes,
            "MedRoofs_Merged"
        );
        this.smallFactories._roofMeshes = SceneOptimizer.mergeMeshArray(
            this.smallFactories.group,
            this.smallFactories._roofMeshes,
            "SmallRoofs_Merged"
        );
        this.cabins._roofMeshes = SceneOptimizer.mergeMeshArray(
            this.cabins.group,
            this.cabins._roofMeshes,
            "CabinRoofs_Merged"
        );

        const megaExcludes = new Set([
            ...(this.factories._roofMeshes || []),
            ...(this.factories._mixers || []),
            ...(this.factories._rotaryDrums || []),
            ...(this.factories._packerPresses || []),
            ...(this.factories._bakedBatches || []).map((x) => x.mesh),
            ...(this.factories._packedBoxes || []).map((x) => x.mesh),
            ...(this.factories._spiralPanettones || []).map((x) => x.mesh),
            ...((this.factories._mega3Lines || []).flatMap((l) => [
                ...l.presses,
                ...l.panettones.map((x) => x.mesh),
                ...l.boxes.map((x) => x.mesh)
            ]))
        ]);
        if (this.factories._giantPanettone) megaExcludes.add(this.factories._giantPanettone);
        if (this.factories._jibCrane) megaExcludes.add(this.factories._jibCrane);
        SceneOptimizer.mergeStaticGroup(this.factories.group, megaExcludes, { preserveShadows: false });

        const medExcludes = new Set([
            ...(this.mediumFactories._roofMeshes || []),
            ...(this.mediumFactories._coolingFans || []),
            ...(this.mediumFactories._agitators || [])
        ]);
        SceneOptimizer.mergeStaticGroup(this.mediumFactories.group, medExcludes, { preserveShadows: false });

        const smallExcludes = new Set([
            ...(this.smallFactories._roofMeshes || []),
            ...(this.smallFactories._rotors || [])
        ]);
        SceneOptimizer.mergeStaticGroup(this.smallFactories.group, smallExcludes, { preserveShadows: false });

        const cabinExcludes = new Set([
            ...(this.cabins._roofMeshes || []),
            ...(this.cabins._campfires || []).flatMap((c) => [c.innerFlame, c.outerFlame])
        ]);
        SceneOptimizer.mergeStaticGroup(this.cabins.group, cabinExcludes, { preserveShadows: false });

        SceneOptimizer.mergeStaticGroup(this.bridges.group, new Set(), { preserveShadows: false });

        const skyExcludes = new Set([
            ...(this.skylineLandmarks._clockHands || [])
        ]);
        if (this.skylineLandmarks._ferrisWheel) skyExcludes.add(this.skylineLandmarks._ferrisWheel);
        if (this.skylineLandmarks._beaconTop) skyExcludes.add(this.skylineLandmarks._beaconTop);
        if (this.skylineLandmarks._coolingSteam) skyExcludes.add(this.skylineLandmarks._coolingSteam);
        SceneOptimizer.mergeStaticGroup(this.skylineLandmarks.group, skyExcludes, { preserveShadows: true });

        const plazaExcludes = new Set(
            (this.winterPlaza._skaters || []).map((s) => s.mesh)
        );
        SceneOptimizer.mergeStaticGroup(this.winterPlaza.group, plazaExcludes, { preserveShadows: false });

        const decorExcludes = new Set([
            ...(this.christmasDecor._totemRings || []),
            ...(this.christmasDecor._lightSculptures || [])
        ]);
        if (this.christmasDecor._magicSparkles) decorExcludes.add(this.christmasDecor._magicSparkles);
        SceneOptimizer.mergeStaticGroup(this.christmasDecor.group, decorExcludes, { preserveShadows: false });

        const yardExcludes = new Set();
        if (this.yard._trolley) yardExcludes.add(this.yard._trolley);
        SceneOptimizer.mergeStaticGroup(this.yard.group, yardExcludes, { preserveShadows: false });

        const truckExcludes = new Set((this.truckTraffic.trucks || []).map((t) => t.root));
        SceneOptimizer.mergeStaticGroup(this.truckTraffic.group, truckExcludes, { preserveShadows: false });

        const cableExcludes = new Set([
            ...(this.cableCar._pulleys || []),
            ...(this.cableCar._cabins || []).map((c) => c.mesh)
        ]);
        SceneOptimizer.mergeStaticGroup(this.cableCar.group, cableExcludes, { preserveShadows: false });

        const railExcludes = new Set([
            ...(this.railway._cars || []).map((c) => c.mesh)
        ]);
        if (this.railway._steamParticles) railExcludes.add(this.railway._steamParticles);
        SceneOptimizer.mergeStaticGroup(this.railway.group, railExcludes, { preserveShadows: false });

        SceneOptimizer.mergeStaticGroup(this.fuelStation.group, new Set(), { preserveShadows: false });

        if (this.spectatorLine) {
            const specExcludes = new Set();
            if (this.spectatorLine._cabin) specExcludes.add(this.spectatorLine._cabin);
            SceneOptimizer.mergeStaticGroup(this.spectatorLine.group, specExcludes, { preserveShadows: false });
        }
        if (this.interiorDirector) {
            SceneOptimizer.mergeStaticGroup(this.interiorDirector.group, new Set(), { preserveShadows: false });
        }
    }

    _toggleCableCarRide() {
        if (this.cameraManager.isRiding()) {
            this.cameraManager.toggleRideCabin(null);
            return "🚠 Bajaste de la cabina del teleférico.";
        }
        const cabin = this.cableCar.getNearestPassengerCabin(this.cameraManager.camera.position);
        if (!cabin) return "⚠️ No hay cabinas disponibles.";
        this.cameraManager.toggleRideCabin(cabin.mesh, this.cameraManager.camera.position);
        return "🚠 ¡Abordaste el teleférico! Pulsa [Espacio] o [E] para bajar.";
    }

    _bindUIEvents() {
        const ui = this._ui;

        ui.godModeBtn?.addEventListener("click", () => this._setMovementMode("god"));
        ui.touristModeBtn?.addEventListener("click", () => this._setMovementMode("tourist"));
        ui.snowToggleBtn?.addEventListener("click", () => this._toggleSnow());
        ui.snowIntensitySlider?.addEventListener("input", () => {
            const value = Number(ui.snowIntensitySlider.value) / 100;
            this.atmosphere?.setSnowIntensity(value);
            if (ui.snowIntensityLabel) ui.snowIntensityLabel.textContent = `${Math.round(value * 100)}%`;
        });
        ui.tourBtn?.addEventListener("click", () => this._toggleGuidedTour());
        ui.tourNextBtn?.addEventListener("click", () => this.guidedTour?.nextStop());
        ui.tourStopBtn?.addEventListener("click", () => this.guidedTour?.stop());
        ui.fireworksBtn?.addEventListener("click", () => {
            this.fireworks.launchRandomBurst();
            this.fireworks.launchRandomBurst();
        });

        window.addEventListener("keydown", (e) => {
            if (e.key.toLowerCase() === "e" && this.cameraManager.movementMode === "tourist") {
                this._interact();
            }
        });

        for (const btn of ui.camButtons) {
            btn.addEventListener("click", () => {
                this._selectCamera(btn.dataset.cam);
            });
        }

        ui.weatherBtn?.addEventListener("click", () => this._toggleWeather());

        ui.cinemaBtn?.addEventListener("click", () => {
            this.guidedTour?.stop();
            if (this.cameraManager.exploreMode) this._setMovementMode("orbit");
            const next = !this.cameraManager.cinemaOrbit;
            this.cameraManager.setCinemaOrbit(next);
            ui.cinemaBtn.classList.toggle("active", next);
        });

        ui.bloomBtn?.addEventListener("click", () => this._toggleBloom());
        ui.wireframeBtn?.addEventListener("click", () => this._toggleWireframe());
        ui.fastModeBtn?.addEventListener("click", () => this._toggleFastMode());
        ui.xrayRoofBtn?.addEventListener("click", () => this._toggleRoofXRay());
        ui.musicBtn?.addEventListener("click", () => {
            this.ambientAudio?.toggle().then((st) => this.soundFx?.setEnabled(st.isPlaying && !st.isMuted));
        });
        ui.qcGameBtn?.addEventListener("click", () => this.qcGame?.start());
        ui.midnightShowBtn?.addEventListener("click", () => this._triggerMidnightShow());

        ui.spectatorRouteBtn?.addEventListener("click", () => this._toggleSpectatorRoute());
        ui.interiorDirBtn?.addEventListener("click", () => this._toggleInteriorDrawer());
        ui.closeDrawerBtn?.addEventListener("click", () => this._toggleInteriorDrawer(false));

        ui.specPrevBtn?.addEventListener("click", () => this.spectatorLine?.jumpToStop(-1, true));
        ui.specNextBtn?.addEventListener("click", () => this.spectatorLine?.jumpToStop(1, true));
        ui.specPauseBtn?.addEventListener("click", () => {
            const p = this.spectatorLine?.togglePause();
            if (ui.specPauseBtn) ui.specPauseBtn.textContent = p ? "▶ Seguir" : "⏸ Pausa";
        });
        ui.specSpeedBtn?.addEventListener("click", () => {
            const s = this.spectatorLine?.cycleSpeed();
            if (ui.specSpeedBtn) ui.specSpeedBtn.textContent = `${s}× vel`;
        });
        ui.specExitBtn?.addEventListener("click", () => this._stopSpectatorRoute());
        for (const btn of ui.specCamBtns) {
            btn.addEventListener("click", () => {
                this.spectatorLine?.setCameraMode(btn.dataset.specCam);
                for (const b of ui.specCamBtns) b.classList.toggle("active", b === btn);
            });
        }

        ui.fogSlider?.addEventListener("input", () => {
            const v = parseFloat(ui.fogSlider.value);
            this.terrain.setFogDensity(v);
            if (ui.fogDensityLabel) {
                ui.fogDensityLabel.textContent = `${Math.round(v * 100)}%`;
            }
        });

        ui.pauseTimeBtn?.addEventListener("click", () => this._toggleDayPause());

        ui.timeSlider?.addEventListener("input", () => {
            this.environment.worldTime = parseFloat(ui.timeSlider.value);
        });

        for (const btn of ui.presetTimeBtns) {
            btn.addEventListener("click", () => {
                this.environment.worldTime = parseFloat(btn.dataset.time);
                if (ui.timeSlider) ui.timeSlider.value = btn.dataset.time;
            });
        }
    }

    _bindShortcuts() {
        const keyMap = {
            "1": "overview",
            "2": "mega1",
            "3": "mega2",
            "4": "silos",
            "5": "logistics",
            "6": "village",
            "7": "sweets",
            "8": "mega3",
            "9": "sleigh"
        };

        window.addEventListener("keydown", (e) => {
            if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;

            if (keyMap[e.key]) {
                this._selectCamera(keyMap[e.key]);
            } else if (e.key === "f" || e.key === "F") {
                const nextMode = this.cameraManager.movementMode === "tourist" ? "god" : "tourist";
                this._setMovementMode(nextMode);
            } else if (e.key === "g" || e.key === "G") {
                this._toggleGuidedTour();
            } else if (e.key === "k" || e.key === "K") {
                this.fireworks.launchRandomBurst();
            } else if (e.key === "t" || e.key === "T") {
                this._toggleDayPause();
            } else if (e.key === "n" || e.key === "N") {
                this._toggleWeather();
            } else if (e.key === "v" || e.key === "V") {
                this._toggleSnow();
            } else if (e.key === "b" || e.key === "B") {
                this._toggleBloom();
            } else if (e.key === "m" || e.key === "M") {
                this._toggleWireframe();
            } else if (e.key === "l" || e.key === "L") {
                this._toggleFastMode();
            } else if (e.key === "i" || e.key === "I") {
                this._toggleRoofXRay();
            } else if (e.key === "p" || e.key === "P") {
                this.ambientAudio?.toggle().then((st) => this.soundFx?.setEnabled(st.isPlaying && !st.isMuted));
            } else if (e.key === "r" || e.key === "R") {
                this._toggleSpectatorRoute();
            } else if (e.key === "u" || e.key === "U") {
                this._toggleInteriorDrawer();
            } else if (e.key === "j" || e.key === "J") {
                if (this.qcGame?.active) this.qcGame.stop();
                else this.qcGame?.start();
            } else if (e.key === "o" || e.key === "O") {
                this._triggerMidnightShow();
            }
        });
    }

    _triggerMidnightShow() {
        // Llevar suavemente a noche navideña si está de pleno día para apreciar el espectáculo
        if (this.environment.nightFactor < 0.35) {
            this.environment.worldTime = 0.0;
            if (this._ui.timeSlider) this._ui.timeSlider.value = "0";
        }
        this.midnightShow?.startManual();
    }

    _populateInteriorDirectory() {
        const list = this._ui.interiorList;
        if (!list || !this.interiorDirector) return;
        list.innerHTML = "";
        for (const dest of this.interiorDirector.destinations) {
            const btn = document.createElement("button");
            btn.className = "interior-item";
            btn.innerHTML = `
                <span class="interior-icon">${dest.icon}</span>
                <span class="interior-text">
                    <span class="interior-name">${dest.title}</span>
                    <span class="interior-purpose">${dest.purpose}</span>
                </span>
            `;
            btn.addEventListener("click", () => this._visitInterior(dest));
            list.appendChild(btn);
        }
    }

    _toggleInteriorDrawer(forceState = null) {
        const d = this._ui.interiorDrawer;
        if (!d) return;
        const show = forceState !== null ? forceState : d.classList.contains("hidden");
        d.classList.toggle("hidden", !show);
        this._ui.interiorDirBtn?.classList.toggle("active", show);
    }

    _visitInterior(dest) {
        this._stopSpectatorRoute();
        this.guidedTour?.stop();
        this._setMovementMode("tourist");
        if (this._roofXRay) this._toggleRoofXRay();

        this.cameraManager.camera.position.set(dest.spawn.x, dest.spawn.y, dest.spawn.z);
        const dx = dest.lookAt.x - dest.spawn.x;
        const dy = dest.lookAt.y - dest.spawn.y;
        const dz = dest.lookAt.z - dest.spawn.z;
        const horiz = Math.max(0.001, Math.hypot(dx, dz));
        this.cameraManager._yaw = Math.atan2(-dx, -dz);
        this.cameraManager._pitch = Math.atan2(dy, horiz);
        this.cameraManager._velocity.set(0, 0, 0);
        this.cameraManager._verticalVelocity = 0;

        this._showToast(`${dest.icon} Interior: ${dest.title} — pulsa [E] en la consola azul.`);
    }

    _toggleSpectatorRoute() {
        if (this.spectatorLine?.active) {
            this._stopSpectatorRoute();
        } else {
            this._startSpectatorRoute();
        }
    }

    _startSpectatorRoute() {
        if (!this.spectatorLine) return;
        this.guidedTour?.stop();
        this.cameraManager.setCinemaOrbit(false);
        this._ui.cinemaBtn?.classList.remove("active");
        if (this._ui.spectatorBanner) this._ui.spectatorBanner.classList.remove("hidden");
        this._ui.spectatorRouteBtn?.classList.add("active");
        if (this._ui.spectatorRouteBtn) {
            this._ui.spectatorRouteBtn.textContent = "⏹ Salir de Ruta (R)";
        }
        if (this._ui.specPauseBtn) this._ui.specPauseBtn.textContent = "⏸ Pausa";
        document.body.classList.remove("tourist-mode");
        this._ui.interactPrompt?.classList.add("hidden");

        this.spectatorLine.start((info) => {
            if (this._ui.specTitle) this._ui.specTitle.textContent = info.stop.name;
            if (this._ui.specAlt) this._ui.specAlt.textContent = `${info.altitude.toLocaleString("es-PE")} m s.n.m.`;
            if (this._ui.specStopBadge) this._ui.specStopBadge.textContent = `${info.index + 1} / ${info.total}`;
            if (this._ui.specDesc) this._ui.specDesc.textContent = info.stop.desc;
            if (this._ui.specProgressFill) {
                this._ui.specProgressFill.style.width = `${(info.progress * 100).toFixed(1)}%`;
            }
        });
    }

    _stopSpectatorRoute() {
        if (!this.spectatorLine?.active) return;
        this.spectatorLine.stop();
        this._ui.spectatorBanner?.classList.add("hidden");
        this._ui.spectatorRouteBtn?.classList.remove("active");
        if (this._ui.spectatorRouteBtn) {
            this._ui.spectatorRouteBtn.textContent = "🚡 Viajar en Ruta Espectador (R)";
        }
        this.cameraManager.applyPreset("overview", true);
    }

    _toggleRoofXRay() {
        this._roofXRay = !this._roofXRay;
        this.factories?.setRoofXRay(this._roofXRay);
        this.mediumFactories?.setRoofXRay(this._roofXRay);
        this.smallFactories?.setRoofXRay(this._roofXRay);
        this.cabins?.setRoofXRay(this._roofXRay);
        if (this._ui.xrayRoofBtn) {
            this._ui.xrayRoofBtn.classList.toggle("active", this._roofXRay);
            this._ui.xrayRoofBtn.textContent = `🏛️ Interiores: ${this._roofXRay ? "ON" : "OFF"}`;
        }
    }

    _updateMusicButton(state) {
        const btn = this._ui.musicBtn;
        if (!btn) return;
        const active = state.isPlaying && !state.isMuted;
        btn.classList.toggle("active", active);
        btn.textContent = state.isMuted
            ? "🔇 Audio: OFF"
            : (state.isPlaying ? "🔊 Audio: ON" : "🎵 Audio: Clic");
    }

    _toggleGuidedTour() {
        if (!this.guidedTour) return;
        if (this.guidedTour.active) {
            this.guidedTour.stop();
        } else {
            this.guidedTour.start();
            this._ui.tourBtn?.classList.add("active");
            this._ui.godModeBtn?.classList.add("active");
            this._ui.touristModeBtn?.classList.remove("active");
            document.body.classList.remove("tourist-mode");
        }
    }

    _setMovementMode(mode) {
        this._stopSpectatorRoute();
        this.guidedTour?.stop();
        this.cameraManager.setMovementMode(mode);
        document.body.classList.toggle("tourist-mode", mode === "tourist");
        document.body.classList.toggle("exploring", mode === "god" || mode === "tourist");
        this._ui.godModeBtn?.classList.toggle("active", mode === "god" || mode === "orbit");
        this._ui.touristModeBtn?.classList.toggle("active", mode === "tourist");
        if (mode !== "tourist") this._ui.interactPrompt?.classList.add("hidden");
        if (mode !== "orbit" && this._ui.cinemaBtn) this._ui.cinemaBtn.classList.remove("active");
    }

    _toggleSnow() {
        const enabled = this.atmosphere.toggleSnow();
        if (this._ui.snowToggleBtn) {
            this._ui.snowToggleBtn.classList.toggle("active", enabled);
            this._ui.snowToggleBtn.textContent = `❄️ Nieve Cielo: ${enabled ? "ON" : "OFF"}`;
        }
    }

    _interact() {
        if (this.cameraManager.isRiding()) {
            const msg = this._toggleCableCarRide();
            this._showToast(msg);
            return;
        }
        const item = this.collisionWorld.findNearestInteractable(this.cameraManager.camera.position);
        if (!item) return;
        const result = item.onInteract?.();
        if (result === null) return;
        this._showToast(typeof result === "string" ? result : item.label);
    }

    _showToast(message) {
        if (!this._ui.toastBanner || !message) return;
        this._ui.toastBanner.textContent = message;
        this._ui.toastBanner.classList.remove("hidden");
        clearTimeout(this._toastTimer);
        this._toastTimer = setTimeout(() => this._ui.toastBanner.classList.add("hidden"), 2600);
    }

    _selectCamera(name) {
        this._stopSpectatorRoute();
        this.guidedTour?.stop();
        this.cameraManager.applyPreset(name);
        document.body.classList.remove("tourist-mode", "exploring");
        this._ui.godModeBtn?.classList.add("active");
        this._ui.touristModeBtn?.classList.remove("active");
        for (const btn of this._ui.camButtons) {
            btn.classList.toggle("active", btn.dataset.cam === name);
        }
    }

    _toggleWeather() {
        const preset = this.atmosphere.cycleWeather();
        if (this._ui.weatherBtn) {
            this._ui.weatherBtn.textContent = preset.label;
        }
    }

    _toggleBloom() {
        const next = !this.sceneManager.bloomEnabled;
        this.sceneManager.setBloomEnabled(next);
        if (this._ui.bloomBtn) {
            this._ui.bloomBtn.classList.toggle("active", next);
            this._ui.bloomBtn.textContent = `✨ Bloom: ${next ? "ON" : "OFF"}`;
        }
    }

    _toggleWireframe() {
        const next = !this.materials.isWireframe;
        this.materials.setWireframe(next);
        if (this._ui.wireframeBtn) {
            this._ui.wireframeBtn.classList.toggle("active", next);
            this._ui.wireframeBtn.textContent = `🕸️ Malla: ${next ? "ON" : "OFF"}`;
        }
    }

    _toggleFastMode() {
        const next = !this.sceneManager.fastMode;
        this.sceneManager.setFastMode(next);
        if (this._ui.fastModeBtn) {
            this._ui.fastModeBtn.classList.toggle("active", next);
            this._ui.fastModeBtn.textContent = `⚡ Fluido: ${next ? "ON" : "OFF"}`;
        }
    }

    _updateGpuBadge() {
        const el = this._ui.gpuBadge;
        if (!el) return;
        const info = this.sceneManager.getGpuInfo();
        const api = info.isWebGL2 ? "WebGL2" : "WebGL1";
        el.classList.toggle("gpu-software", info.isSoftware);
        el.textContent = info.isSoftware
            ? `⚠️ CPU/Software: ${info.shortName} · ${api}`
            : `🖥️ GPU: ${info.shortName} · ${api}`;
        el.title = [
            `Renderizador: ${info.rawRenderer}`,
            info.rawVendor ? `Fabricante: ${info.rawVendor}` : null,
            `API: ${api}`,
            `Textura máx: ${info.maxTextureSize}px`,
            `Anisotropía aplicada: ${info.recommendedAnisotropy}× (máx ${info.maxAnisotropy}×)`,
            info.isSoftware
                ? "Estado: Sin aceleración hardware GPU. Actívala en la configuración del navegador o usa Modo Fluido (L)."
                : "Estado: Aceleración por hardware GPU activa."
        ].filter(Boolean).join("\n");
    }

    _toggleDayPause() {
        this.environment.dayPaused = !this.environment.dayPaused;
        if (this._ui.pauseTimeBtn) {
            this._ui.pauseTimeBtn.textContent = this.environment.dayPaused ? "▶" : "⏸";
        }
    }

    _formatTime(worldTime) {
        const hoursFloat = worldTime * 24;
        const h = Math.floor(hoursFloat) % 24;
        const m = Math.floor((hoursFloat - Math.floor(hoursFloat)) * 60);
        const hh = String(h).padStart(2, "0");
        const mm = String(m).padStart(2, "0");

        let icon = "🌙";
        if (h >= 6 && h < 8) icon = "🌅";
        else if (h >= 8 && h < 17) icon = "☀️";
        else if (h >= 17 && h < 19) icon = "🌇";

        return `${hh}:${mm} ${icon}`;
    }

    _onResize() {
        const w = window.innerWidth;
        const h = window.innerHeight;
        this.cameraManager.resize(w, h);
        this.sceneManager.resize(w, h);
    }

    _animate(now) {
        requestAnimationFrame(this._animate);

        const dt = Math.max(0, Math.min((now - this._lastTime) / 1000, 0.1));
        this._lastTime = now;
        this._elapsed += dt;

        const focusPos = this.cameraManager.exploreMode
            ? this.cameraManager.camera.position
            : this.cameraManager.controls.target;
        this.environment.update(dt, this._elapsed, focusPos);
        this.sceneManager.setBloomStrength(
            this.config.atmosphere.bloom.strength *
            (0.12 + 0.88 * this.environment.nightFactor) *
            this._bloomPulseMult
        );
        this.terrain.update(dt, this.environment.nightFactor);
        this.factories.update(dt, this._elapsed);
        this.mediumFactories.update(dt);
        this.smallFactories.update(dt, this._elapsed);
        this.conveyor.update(dt);
        this.yard.update(dt, this._elapsed);
        this.cableCar.update(dt, this._elapsed);
        this.christmasTree.update(dt, this._elapsed, this.environment.nightFactor);
        this.winterPlaza.update(dt, this._elapsed, this.environment.nightFactor);
        this.christmasDecor.update(dt, this._elapsed, this.environment.nightFactor);
        this.skylineLandmarks.update(dt, this._elapsed, this.environment.nightFactor);
        this.cabins.update(dt, this._elapsed, this.environment.nightFactor);
        this.railway.update(dt);
        this.santaSleigh.update(dt, this._elapsed);
        this.truckTraffic.update(dt, this.environment.nightFactor);
        this.fuelStation.update(dt, this.truckTraffic.trucks);
        this.robotFleet.update(dt, this._elapsed);
        this.atmosphere.update(dt, this._elapsed);
        this.fireworks.update(dt, this.environment.nightFactor);
        this.goldenMission.update(dt, this._elapsed);
        this.interiorDirector?.update(dt, this._elapsed);
        this.npcSystem?.update(dt, this._elapsed);
        this.midnightShow?.update(dt, this.environment.worldTime);
        this.spectatorLine?.update(dt, this.cameraManager.camera, this.environment.nightFactor);
        this.soundFx?.update(dt, this.cameraManager.camera.position, {
            trainPos: this.railway?.getTrainWorldPosition(),
            factoryPositions: this._factoryAudioPoints,
            campfirePositions: this._campfireAudioPoints,
            turboActive: Boolean(this.interiorDirector?.state?.turboMode)
        });
        this.clouds.update(dt, this.environment.nightFactor, this.environment.fog?.color);

        if (this.spectatorLine?.active) {
            // La cámara está gobernada por el Expreso Panorámico Real
        } else if (this.guidedTour?.active) {
            this.guidedTour.update(dt);
        } else {
            this.cameraManager.update(dt);
        }

        this.lightPool.update(
            this.cameraManager.camera.position,
            this._elapsed,
            this.environment.nightFactor
        );

        const near = this.cameraManager.movementMode === "tourist"
            ? (this.cameraManager.isRiding()
                ? { label: "Cabina Teleférico: Bajar (E o Espacio)" }
                : this.collisionWorld.findNearestInteractable(this.cameraManager.camera.position))
            : null;
        this._ui.interactPrompt?.classList.toggle("hidden", !near);
        if (near && this._ui.interactText) this._ui.interactText.textContent = near.label;

        this.sceneManager.render(this.cameraManager.camera);

        this._minimapAccum += dt;
        if (this._minimapAccum >= 0.065) {
            this._minimapAccum = 0;
            this.minimap?.update(
                this.cameraManager.camera,
                this.truckTraffic.trucks,
                this.railway.getTrainWorldPosition(),
                this.goldenMission.items,
                this.santaSleigh.getSleighWorldPosition(),
                this.spectatorLine
                    ? { stops: this.spectatorLine.stops, cabinPos: this.spectatorLine.getCabinWorldPosition() }
                    : null
            );
        }

        this._ecoAccum += dt;
        if (this._ecoAccum >= 0.5 && this.interiorDirector) {
            this._ecoAccum = 0;
            const st = this.interiorDirector.state;
            const ui2 = this._ui;
            if (ui2.ecoRate) ui2.ecoRate.textContent = `${st.ratePerMin.toLocaleString("es-PE")} /min`;
            if (ui2.ecoFlour) ui2.ecoFlour.textContent = `${Math.round(st.flourLevel)}%`;
            if (ui2.ecoBatches) ui2.ecoBatches.textContent = `${st.specialBatches}`;
            if (ui2.ecoTotal) ui2.ecoTotal.textContent = st.totalProduced.toLocaleString("es-PE");
        }

        const ui = this._ui;
        if (ui.timeSlider && !ui.timeSlider.matches(":active")) {
            ui.timeSlider.value = this.environment.worldTime;
        }
        if (ui.timeDisplay) {
            const label = this._formatTime(this.environment.worldTime);
            if (label !== this._lastTimeLabel) {
                this._lastTimeLabel = label;
                ui.timeDisplay.textContent = label;
            }
        }

        this._fpsFrames++;
        this._fpsAccum += dt;
        if (this._fpsAccum >= 0.5) {
            this._currentFps = Math.round(this._fpsFrames / this._fpsAccum);
            this._fpsFrames = 0;
            this._fpsAccum = 0;

            const stats = this.sceneManager.getRenderStats();
            if (ui.statsFps) ui.statsFps.textContent = `${this._currentFps} FPS`;
            if (ui.statsGeo) ui.statsGeo.textContent = `${(stats.triangles / 1000).toFixed(1)}K △`;
            if (ui.statsDraws) ui.statsDraws.textContent = `${stats.calls} draws`;
        }
    }
}

new AlpineFactoryApp();
