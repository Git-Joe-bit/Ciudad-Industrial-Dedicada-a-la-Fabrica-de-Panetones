import * as THREE from "three";

/**
 * Sistema de NPCs Capataces y Guías Navideños (POO).
 * Coloca 6 personajes estilizados animados dentro de las salas clave con:
 * - Saludo contextual y estado de misión en vivo
 * - Marcador flotante dorado (! / ✓)
 * - Botón de acción directa conectado al minijuego, economía o espectáculos
 */
export class NpcGuideSystem {
    constructor(config, materialManager, collisionWorld, hooks = {}) {
        this.config = config;
        this.materials = materialManager;
        this.collisionWorld = collisionWorld;
        this.hooks = hooks; // { getState, onOpenQC, onStartSpectator, onStartMidnightShow, onQuestUpdate, onChime, onAction }

        this.group = new THREE.Group();
        this.group.name = "NpcGuideSystem";
        this.npcs = [];
        this.completedQuests = new Set();

        this._specs = [
            {
                id: "alfredo",
                name: "Maestro Alfredo",
                role: "Jefe de Panadería Piloto",
                avatar: "👨‍🍳",
                coatColor: 0xffffff,
                hatColor: 0xdc2626,
                pos: { x: -42.5, y: 42.36, z: 25.4 },
                rotY: 0.7,
                questId: "qc_pass",
                dialog: () => this.completedQuests.has("qc_pass")
                    ? "¡Excelente ojo panadero! Los hornos trabajan con tus estrellas de calidad."
                    : "¡Hola! Necesitamos aprobar 8 panetones en la cinta de Control de Calidad. ¿Me ayudas?",
                actionLabel: "🧪 Abrir Control de Calidad",
                onAction: () => this.hooks.onOpenQC?.()
            },
            {
                id: "elena",
                name: "Jefa Elena",
                role: "Supervisora de Silos y Molienda",
                avatar: "👷‍♀️",
                coatColor: 0xf59e0b,
                hatColor: 0x0f172a,
                pos: { x: -105.0, y: 46.45, z: -72.0 },
                rotY: 0.4,
                questId: "flour_refill",
                dialog: () => {
                    const flour = Math.round(this.hooks.getState?.().flourLevel ?? 90);
                    return this.completedQuests.has("flour_refill")
                        ? `¡Gracias! Los silos están suministrando harina alpina (${flour}%).`
                        : `La reserva de harina está al ${flour}%. Pulsa el botón o la consola azul para reabastecer al 100%.`;
                },
                actionLabel: "🌾 Reabastecer Harina 100%",
                onAction: () => {
                    this.hooks.onRefillFlour?.();
                    this.completeQuest("flour_refill");
                }
            },
            {
                id: "mateo",
                name: "Ing. Mateo",
                role: "Control de Subestación Eléctrica",
                avatar: "⚡",
                coatColor: 0x0284c7,
                hatColor: 0xfacc15,
                pos: { x: -86.5, y: 46.36, z: -55.0 },
                rotY: 0.8,
                questId: "power_boost",
                dialog: () => this.completedQuests.has("power_boost")
                    ? "¡Red eléctrica al máximo esplendor! Toda la ciudad brilla hoy."
                    : "¿Quieres iluminar la ciudad navideña al 135%? Activa el Overclock luminoso aquí mismo.",
                actionLabel: "⚡ Activar Red 135%",
                onAction: () => {
                    this.hooks.onBoostPower?.();
                    this.completeQuest("power_boost");
                }
            },
            {
                id: "clara",
                name: "Maestra Clara",
                role: "Chocolatería y Frutas Confitadas",
                avatar: "🍫",
                coatColor: 0x7c2d12,
                hatColor: 0x15803d,
                pos: { x: 88.5, y: 39.45, z: 100.5 },
                rotY: 0.5,
                questId: "special_batch",
                dialog: () => this.completedQuests.has("special_batch")
                    ? "¡Delicioso aroma a cacao y canela! El lote especial ya va en camino."
                    : "¡Estamos preparando el Lote Especial de Navidad con frutas confitadas! ¿Lo aprobamos?",
                actionLabel: "🍫 Lanzar Lote Especial",
                onAction: () => {
                    this.hooks.onSpecialBatch?.();
                    this.completeQuest("special_batch");
                }
            },
            {
                id: "bruno",
                name: "Técnico Bruno",
                role: "Taller Central de Robótica",
                avatar: "🤖",
                coatColor: 0x15803d,
                hatColor: 0x38bdf8,
                pos: { x: 65.2, y: 39.36, z: 86.2 },
                rotY: 0.6,
                questId: "robot_turbo",
                dialog: () => this.completedQuests.has("robot_turbo")
                    ? "¡Los 26 robots cargadores van a toda máquina por toda la cordillera!"
                    : "El taller tiene listo el modo Turbo para los 26 robots navideños. ¿Lo activamos?",
                actionLabel: "🤖 Activar Turbo Robots",
                onAction: () => {
                    this.hooks.onRobotTurbo?.();
                    this.completeQuest("robot_turbo");
                }
            },
            {
                id: "lucia",
                name: "Directora Lucía",
                role: "Palacio de Exhibición del Panetón",
                avatar: "👑",
                coatColor: 0x991b1b,
                hatColor: 0xfbbf24,
                pos: { x: 190.5, y: 40.5, z: 68.5 },
                rotY: -0.4,
                questId: null,
                dialog: () => "¡Bienvenido al Palacio Real del Panetón! Te invito a subir al Expreso Panorámico o ver el Show de Medianoche (00:00).",
                actionLabel: "🎆 Lanzar Show 00:00",
                onAction: () => this.hooks.onStartMidnightShow?.()
            }
        ];

        this._el = {
            card: document.getElementById("npcDialogCard"),
            avatar: document.getElementById("npcAvatar"),
            name: document.getElementById("npcName"),
            role: document.getElementById("npcRole"),
            text: document.getElementById("npcText"),
            actionBtn: document.getElementById("npcActionBtn"),
            closeBtn: document.getElementById("npcCloseBtn")
        };

        this._activeNpc = null;
        this._el.closeBtn?.addEventListener("click", () => this.closeDialog());
        this._el.actionBtn?.addEventListener("click", () => {
            if (!this._activeNpc) return;
            this.hooks.onChime?.(1.18);
            this._activeNpc.onAction?.();
            this.openDialog(this._activeNpc);
        });
    }

    build() {
        for (const spec of this._specs) {
            const g = new THREE.Group();
            g.position.set(spec.pos.x, spec.pos.y, spec.pos.z);
            g.rotation.y = spec.rotY;

            const coatMat = new THREE.MeshStandardMaterial({ color: spec.coatColor, roughness: 0.65 });
            const skinMat = new THREE.MeshStandardMaterial({ color: 0xfcd5b5, roughness: 0.55 });
            const hatMat = new THREE.MeshStandardMaterial({ color: spec.hatColor, roughness: 0.45 });

            // Piernas y botas
            const legGeo = new THREE.CylinderGeometry(0.14, 0.13, 0.72, 8);
            for (const lx of [-0.18, 0.18]) {
                const leg = new THREE.Mesh(legGeo, this.materials.get("darkSteel"));
                leg.position.set(lx, 0.36, 0);
                g.add(leg);
            }

            // Abrigo / torso
            const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.92, 10), coatMat);
            torso.position.y = 1.08;
            torso.castShadow = true;
            g.add(torso);

            // Cabeza
            const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), skinMat);
            head.position.y = 1.78;
            g.add(head);

            // Gorro festivo / casco de seguridad
            const hat = new THREE.Mesh(new THREE.ConeGeometry(0.30, 0.5, 10), hatMat);
            hat.position.y = 2.18;
            g.add(hat);

            // Brazo derecho que saluda
            const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.16), coatMat);
            arm.position.set(0.46, 1.38, 0.12);
            arm.rotation.z = -0.7;
            g.add(arm);

            // Marcador flotante de misión (! dorado / ✓ verde)
            const markerMat = new THREE.MeshStandardMaterial({
                color: 0xfacc15,
                emissive: new THREE.Color(0xf59e0b),
                emissiveIntensity: 1.5
            });
            const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), markerMat);
            marker.position.y = 2.95;
            g.add(marker);

            this.group.add(g);
            this.npcs.push({ ...spec, group: g, arm, marker, markerMat, phase: Math.random() * 6 });

            this.collisionWorld?.addInteractable(
                new THREE.Vector3(spec.pos.x, spec.pos.y + 1.4, spec.pos.z),
                4.4,
                `Hablar con ${spec.name} (${spec.role})`,
                () => {
                    this.hooks.onChime?.(1.0);
                    this.openDialog(spec);
                    return null;
                }
            );
        }
        this.hooks.onQuestUpdate?.(this.completedQuests.size, 5);
        return this.group;
    }

    completeQuest(questId) {
        if (!questId || this.completedQuests.has(questId)) return;
        this.completedQuests.add(questId);

        const npc = this.npcs.find((n) => n.questId === questId);
        if (npc) {
            npc.markerMat.color.setHex(0x4ade80);
            npc.markerMat.emissive.setHex(0x22c55e);
        }
        this.hooks.onQuestComplete?.();
        this.hooks.onQuestUpdate?.(this.completedQuests.size, 5);
    }

    openDialog(spec) {
        this._activeNpc = spec;
        if (!this._el.card) return;
        this._el.card.classList.remove("hidden");
        if (this._el.avatar) this._el.avatar.textContent = spec.avatar;
        if (this._el.name) this._el.name.textContent = spec.name;
        if (this._el.role) this._el.role.textContent = spec.role;
        if (this._el.text) this._el.text.textContent = spec.dialog();
        if (this._el.actionBtn) this._el.actionBtn.textContent = spec.actionLabel;
    }

    closeDialog() {
        this._activeNpc = null;
        this._el.card?.classList.add("hidden");
    }

    update(_dt, elapsedTime) {
        for (const n of this.npcs) {
            n.arm.rotation.z = -0.85 + Math.sin(elapsedTime * 3.8 + n.phase) * 0.42;
            n.marker.rotation.y = elapsedTime * 2.0 + n.phase;
            n.marker.position.y = 2.95 + Math.sin(elapsedTime * 2.8 + n.phase) * 0.14;
        }
    }
}
