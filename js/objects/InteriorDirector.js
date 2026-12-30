import * as THREE from "three";

/**
 * Director de Interiores con Propósito y Estado de Producción (POO).
 * - Equipa los edificios principales con pasillos guiados, letreros interiores de zona
 *   (CanvasTexture) y consolas interactivas [E] conectadas a la economía viva de la ciudad.
 * - Provee un directorio de visita rápida para teletransportarse dentro de cualquier interior.
 */
export class InteriorDirector {
    constructor(config, materialManager, collisionWorld, hooks = {}) {
        this.config = config;
        this.materials = materialManager;
        this.collisionWorld = collisionWorld;
        this.hooks = hooks; // { onToast, onFireworks, onSetRobotSpeed, onSetFactorySpeed, onBoostLights }

        this.group = new THREE.Group();
        this.group.name = "InteriorDirectorDecor";

        // Estado vivo de la metrópoli industrial conectado a las consolas interiores
        this.state = {
            flourLevel: 94,
            powerBoost: false,
            turboMode: false,
            robotsTurbo: false,
            specialBatches: 12,
            tastedCount: 0,
            totalProduced: 12450,
            ratePerMin: 1480
        };

        this._terminalGlows = [];
        this._accum = 0;

        // Lista curada de interiores visitables con propósito real
        this.destinations = [
            {
                id: "mega1_floor",
                title: "Mega-Fábrica 1 · Planta Baja",
                purpose: "Amasado, Horno Túnel y Empaque",
                icon: "🏭",
                spawn: { x: -14, y: 44.3, z: -2.0 },
                lookAt: { x: -8, y: 44.2, z: -16 },
                terminal: { x: -11, y: 42.5, z: -9.5 },
                sign: { x: -14, y: 49.2, z: -1.2, ry: Math.PI, title: "MEGA-FÁBRICA 1 · PRODUCCIÓN", sub: "Amasado → Horno → Empaque Real" },
                walkway: { x: -14, y: 42.52, z: -8.5, w: 3.4, d: 18 },
                actionLabel: "Consola Mega 1: Alternar Turbo de Hornos",
                onAction: () => this._toggleFactoryTurbo()
            },
            {
                id: "mega1_ctrl",
                title: "Mega-Fábrica 1 · Control 2.º Piso",
                purpose: "Supervisión y Oficina de Cata",
                icon: "🖥️",
                spawn: { x: -12, y: 52.8, z: -3.2 },
                lookAt: { x: -24, y: 52.0, z: -4.8 },
                terminal: null,
                sign: { x: -14, y: 56.2, z: -1.0, ry: Math.PI, title: "SALA DE CONTROL · PISO 2", sub: "Supervisión de líneas y laboratorio" },
                walkway: null
            },
            {
                id: "mega2_spiral",
                title: "Mega-Fábrica 2 · Enfriamiento Espiral",
                purpose: "4 Hornos Rotativos y Torre Espiral",
                icon: "🌀",
                spawn: { x: 10, y: 46.3, z: -110.5 },
                lookAt: { x: 14, y: 46.0, z: -126 },
                terminal: { x: 4, y: 44.5, z: -116.5 },
                sign: { x: 10, y: 51.0, z: -110.0, ry: Math.PI, title: "PLANTA 2 · TORRE ESPIRAL", sub: "Hornos Rotativos & Enfriamiento" },
                walkway: { x: 10, y: 44.52, z: -118.5, w: 3.2, d: 16 },
                actionLabel: "Planta 2: Activar Turbo de Enfriamiento",
                onAction: () => this._toggleFactoryTurbo()
            },
            {
                id: "corona_main",
                title: "Megamegafábrica Corona",
                purpose: "5 Líneas Paralelas y 6 Silos Interiores",
                icon: "👑",
                spawn: { x: -142, y: 47.3, z: -125 },
                lookAt: { x: -142, y: 47.5, z: -158 },
                terminal: { x: -135, y: 45.5, z: -134 },
                sign: { x: -142, y: 54.0, z: -122, ry: Math.PI, title: "MEGAMEGAFÁBRICA CORONA", sub: "5 Líneas Simultáneas · 6 Silos" },
                walkway: { x: -142, y: 45.52, z: -145, w: 4.4, d: 44 },
                actionLabel: "Corona: Alternar Turbo de 5 Líneas",
                onAction: () => this._toggleFactoryTurbo()
            },
            {
                id: "citadel_titan",
                title: "Ciudadela Suprema Titán",
                purpose: "6 Líneas Reales a 74 m de Altura",
                icon: "🏰",
                spawn: { x: -295, y: 76.3, z: -340 },
                lookAt: { x: -295, y: 76.0, z: -380 },
                terminal: { x: -286, y: 74.5, z: -352 },
                sign: { x: -295, y: 84.5, z: -335, ry: Math.PI, title: "CIUDADELA SUPREMA TITÁN", sub: "Complejo Industrial Principal (74 m)" },
                walkway: { x: -295, y: 74.52, z: -366, w: 4.6, d: 52 },
                actionLabel: "Titán: Impulsar Producción Global + Fuegos",
                onAction: () => {
                    this._toggleFactoryTurbo();
                    this.hooks.onFireworks?.();
                    return this.state.turboMode
                        ? "🏰 ¡Ciudadela Titán en Modo Turbo! Fuegos lanzados."
                        : "🏰 Ciudadela Titán en velocidad nominal.";
                }
            },
            {
                id: "exhibition_palace",
                title: "Palacio de Exhibición del Panetón",
                purpose: "Galería de Panetones & Cajas Reales",
                icon: "🏛️",
                spawn: { x: 196, y: 42.3, z: 74 },
                lookAt: { x: 185, y: 42.0, z: 58 },
                terminal: { x: 193.5, y: 40.5, z: 68 },
                sign: { x: 185, y: 48.0, z: 76, ry: Math.PI, title: "PALACIO DE EXHIBICIÓN", sub: "Galería Real · Marcas Oficiales" },
                walkway: { x: 196, y: 40.52, z: 66, w: 3.0, d: 18 },
                actionLabel: "Exhibición: Celebrar Presentación Oficial",
                onAction: () => {
                    this.state.specialBatches++;
                    this.hooks.onFireworks?.();
                    return "🏛️ ¡Presentación Real del Panetón celebrada con fuegos artificiales!";
                }
            },
            {
                id: "silos_mill",
                title: "Planta de Silos & Molienda",
                purpose: "Reabastecer Harina para las Fábricas",
                icon: "🌾",
                spawn: { x: -102, y: 48.2, z: -69.5 },
                lookAt: { x: -102, y: 48.0, z: -80 },
                terminal: { x: -97, y: 46.5, z: -72.5 },
                sign: { x: -102, y: 53.0, z: -69.0, ry: Math.PI, title: "MOLIENDA Y SILOS", sub: "Recarga de Harina Industrial [E]" },
                walkway: { x: -102, y: 46.48, z: -74, w: 2.8, d: 12 },
                actionLabel: "Silos: Reabastecer Harina al 100%",
                onAction: () => this._refillFlour()
            },
            {
                id: "chocolaterie",
                title: "Chocolatería & Confitería",
                purpose: "Producir Lotes Especiales de Navidad",
                icon: "🍫",
                spawn: { x: 92, y: 41.2, z: 103.5 },
                lookAt: { x: 92, y: 41.0, z: 94 },
                terminal: { x: 96, y: 39.5, z: 100 },
                sign: { x: 92, y: 45.8, z: 104.2, ry: Math.PI, title: "CHOCOLATERÍA ALPINA", sub: "Frutas Confitadas & Lotes [E]" },
                walkway: { x: 92, y: 39.48, z: 99, w: 2.8, d: 10 },
                actionLabel: "Chocolatería: Preparar Lote Especial Navidad",
                onAction: () => this._brewSpecialBatch()
            },
            {
                id: "bakery_pilot",
                title: "Panadería Piloto & Cata",
                purpose: "Control de Calidad y Degustación",
                icon: "🥐",
                spawn: { x: -40, y: 44.1, z: 27.6 },
                lookAt: { x: -40, y: 43.8, z: 20.5 },
                terminal: { x: -37.2, y: 42.38, z: 24.5 },
                sign: { x: -40, y: 47.4, z: 28.2, ry: Math.PI, title: "PANADERÍA PILOTO", sub: "Control de Calidad & Cata [E]" },
                walkway: null,
                actionLabel: "Cata: Aprobar Horneada Artesanal",
                onAction: () => this._tasteQualitySample()
            },
            {
                id: "substation",
                title: "Subestación Eléctrica",
                purpose: "Potenciar Iluminación de Toda la Ciudad",
                icon: "⚡",
                spawn: { x: -84, y: 48.1, z: -52.2 },
                lookAt: { x: -84, y: 47.8, z: -59 },
                terminal: { x: -81.0, y: 46.38, z: -55.0 },
                sign: { x: -84, y: 51.3, z: -51.7, ry: Math.PI, title: "SUBESTACIÓN ELÉCTRICA", sub: "Red Luminosa Ciudad [E]" },
                walkway: null,
                actionLabel: "Subestación: Alternar Overclock Luminoso",
                onAction: () => this._togglePowerBoost()
            },
            {
                id: "robotics",
                title: "Taller de Robótica",
                purpose: "Acelerar Flota de 26 Robots",
                icon: "🤖",
                spawn: { x: 68, y: 41.1, z: 89.6 },
                lookAt: { x: 68, y: 40.8, z: 82 },
                terminal: { x: 70.8, y: 39.38, z: 86.5 },
                sign: { x: 68, y: 44.3, z: 90.2, ry: Math.PI, title: "TALLER DE ROBÓTICA", sub: "Modo Turbo Flota Robots [E]" },
                walkway: null,
                actionLabel: "Robótica: Alternar Turbo de Robots",
                onAction: () => this._toggleRobotTurbo()
            }
        ];
    }

    build() {
        for (const d of this.destinations) {
            if (d.sign) this._buildInteriorSign(d.sign);
            if (d.walkway) this._buildGuidedWalkway(d.walkway);
            if (d.terminal && d.onAction) {
                this._buildInteractiveTerminal(d.terminal, d.actionLabel, d.onAction);
            }
        }
        return this.group;
    }

    _buildInteriorSign(spec) {
        const canvas = document.createElement("canvas");
        canvas.width = 512;
        canvas.height = 112;
        const ctx = canvas.getContext("2d");

        ctx.fillStyle = "#0b1220";
        ctx.fillRect(0, 0, 512, 112);
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 6;
        ctx.strokeRect(4, 4, 504, 104);

        ctx.textAlign = "center";
        ctx.fillStyle = "#fde68a";
        ctx.font = "bold 28px Inter, sans-serif";
        ctx.fillText(spec.title, 256, 48);

        ctx.fillStyle = "#7dd3fc";
        ctx.font = "600 20px Inter, sans-serif";
        ctx.fillText(spec.sub, 256, 84);

        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.55), mat);
        mesh.position.set(spec.x, spec.y, spec.z);
        mesh.rotation.y = spec.ry ?? 0;
        this.group.add(mesh);
    }

    _buildGuidedWalkway(spec) {
        // Pasillo peatonal de seguridad interior con bordes amarillos para orientar la visita
        const carpet = new THREE.Mesh(
            new THREE.BoxGeometry(spec.w, 0.06, spec.d),
            new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 })
        );
        carpet.position.set(spec.x, spec.y, spec.z);
        carpet.receiveShadow = true;
        this.group.add(carpet);

        const stripeGeo = new THREE.BoxGeometry(0.16, 0.08, spec.d);
        const stripeMat = this.materials.get("gold");
        for (const side of [-1, 1]) {
            const stripe = new THREE.Mesh(stripeGeo, stripeMat);
            stripe.position.set(spec.x + side * (spec.w / 2 - 0.1), spec.y, spec.z);
            this.group.add(stripe);
        }
    }

    _buildInteractiveTerminal(pos, label, onAction) {
        const g = new THREE.Group();
        g.position.set(pos.x, pos.y, pos.z);

        const base = new THREE.Mesh(
            new THREE.BoxGeometry(1.1, 1.25, 0.8),
            this.materials.get("darkSteel")
        );
        base.position.y = 0.62;
        g.add(base);

        const screenMat = new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            emissive: new THREE.Color(0x0ea5e9),
            emissiveIntensity: 1.6,
            roughness: 0.2
        });
        this._terminalGlows.push(screenMat);

        const scr = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.58, 0.1), screenMat);
        scr.position.set(0, 1.42, 0.12);
        scr.rotation.x = -0.35;
        g.add(scr);

        // Aro indicador sutil en el suelo para señalar punto interactivo [E]
        const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.95, 0.06, 6, 20),
            screenMat
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.08;
        g.add(ring);

        this.group.add(g);

        this.collisionWorld?.addInteractable(
            new THREE.Vector3(pos.x, pos.y + 1.2, pos.z),
            4.2,
            label,
            onAction
        );
    }

    _toggleFactoryTurbo() {
        this.state.turboMode = !this.state.turboMode;
        this.hooks.onSetFactorySpeed?.(this.state.turboMode ? 2.1 : 1.0);
        return this.state.turboMode
            ? "⚡ ¡Modo Turbo industrial activado (210% producción)!"
            : "⚙️ Producción restablecida a velocidad normal.";
    }

    _refillFlour() {
        this.state.flourLevel = 100;
        return "🌾 ¡Silos reabastecidos al 100% de harina alpina!";
    }

    _brewSpecialBatch() {
        this.state.specialBatches++;
        this.hooks.onFireworks?.();
        return `🍫 ¡Lote Especial Navidad #${this.state.specialBatches} aprobado!`;
    }

    _tasteQualitySample() {
        this.state.tastedCount++;
        return `🥐 ¡Calidad A+ aprobada! Catas realizadas: ${this.state.tastedCount}.`;
    }

    _togglePowerBoost() {
        this.state.powerBoost = !this.state.powerBoost;
        this.hooks.onBoostLights?.(this.state.powerBoost);
        return this.state.powerBoost
            ? "⚡ ¡Red eléctrica al 135%! Ciudad iluminada al máximo."
            : "💡 Red eléctrica restablecida al 100%.";
    }

    _toggleRobotTurbo() {
        this.state.robotsTurbo = !this.state.robotsTurbo;
        this.hooks.onSetRobotSpeed?.(this.state.robotsTurbo ? 1.9 : 1.0);
        return this.state.robotsTurbo
            ? "🤖 ¡Flota de 26 robots trabajando en Modo Turbo!"
            : "🤖 Flota de robots en velocidad estándar.";
    }

    update(dt, elapsedTime) {
        // Pulso sutil de pantallas terminales
        const pulse = 1.2 + Math.sin(elapsedTime * 3.2) * 0.45;
        for (const m of this._terminalGlows) {
            m.emissiveIntensity = pulse;
        }

        // Simulación viva de producción de panetones
        const flourFactor = this.state.flourLevel > 10 ? 1.0 : 0.45;
        const rate = Math.round(
            (this.state.turboMode ? 2860 : 1480) *
            (this.state.robotsTurbo ? 1.22 : 1.0) *
            flourFactor
        );
        this.state.ratePerMin = rate;

        this._accum += dt;
        if (this._accum >= 0.5) {
            this.state.totalProduced += Math.round((rate / 60) * this._accum);
            const drain = (this.state.turboMode ? 0.55 : 0.25) * this._accum;
            this.state.flourLevel = Math.max(8, this.state.flourLevel - drain);
            this._accum = 0;
        }
    }
}
