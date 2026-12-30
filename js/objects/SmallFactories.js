import * as THREE from "three";

/**
 * 4 Fábricas Pequeñas 100% explorables por dentro (POO), cada una con su función y mobiliario:
 * 1) Panadería Piloto & Degustación
 * 2) Estación de Empaque de Regalos
 * 3) Subestación Eléctrica y Calderas
 * 4) Taller de Mantenimiento y Robótica
 */
export class SmallFactories {
    constructor(config, materialManager, collisionWorld, lightPool = null) {
        this.config = config;
        this.materials = materialManager;
        this.collisionWorld = collisionWorld;
        this.lightPool = lightPool;

        this.group = new THREE.Group();
        this.group.name = "SmallFactories";

        this._rotors = [];
        this._robotChargerGlow = null;
        this._chargerActive = true;
        this._roofMeshes = [];
    }

    build() {
        this._buildBakeryPilot(this.config.smallFactories.bakeryPilot.position);
        this._buildGiftPackingStation(this.config.smallFactories.giftPacking.position);
        this._buildPowerSubstation(this.config.smallFactories.powerSubstation.position);
        this._buildRoboticsWorkshop(this.config.smallFactories.roboticsWorkshop.position);
        for (const extra of this.config.smallFactories.extras || []) {
            if (extra.type === "bakeryPilot") this._buildBakeryPilot(extra.position);
            else if (extra.type === "giftPacking") this._buildGiftPackingStation(extra.position);
            else if (extra.type === "powerSubstation") this._buildPowerSubstation(extra.position);
            else if (extra.type === "observatoryTower") this._buildObservatoryTower(extra.position);
            else if (extra.type === "wrappingLab") this._buildWrappingLab(extra.position);
            else this._buildRoboticsWorkshop(extra.position);
        }
        return this.group;
    }

    /**
     * Casco pequeño explorable (13m x 7.5m x 11m) con puerta abierta al Sur (4m ancho).
     */
    _buildSmallShell(origin, wallMatKey, roofColorKey) {
        const w = 13;
        const h = 7.5;
        const d = 11;

        const g = new THREE.Group();
        g.position.set(origin.x, origin.y, origin.z);

        const floor = new THREE.Mesh(
            new THREE.BoxGeometry(w + 1, 0.35, d + 1),
            this.materials.get("factoryFloor")
        );
        floor.position.y = 0.18;
        floor.receiveShadow = true;
        g.add(floor);
        if (this.collisionWorld) {
            this.collisionWorld.addWalkableBox(
                origin.x - (w + 1) / 2, origin.x + (w + 1) / 2,
                origin.y + 0.36,
                origin.z - (d + 1) / 2, origin.z + (d + 1) / 2
            );
        }

        const wallMat = this.materials.get(wallMatKey);

        // Norte
        const north = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.55), wallMat);
        north.position.set(0, h / 2 + 0.3, -d / 2);
        north.castShadow = true;
        g.add(north);
        this._col(origin, 0, h / 2, -d / 2, w, h, 0.65);

        // Sur con portón de 4m abierto
        const segW = (w - 4) / 2;
        for (const sx of [-(2 + segW / 2), 2 + segW / 2]) {
            const sWall = new THREE.Mesh(new THREE.BoxGeometry(segW, h, 0.55), wallMat);
            sWall.position.set(sx, h / 2 + 0.3, d / 2);
            sWall.castShadow = true;
            g.add(sWall);
            this._col(origin, sx, h / 2, d / 2, segW, h, 0.65);
        }
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(4.2, h - 4.2, 0.6), wallMat);
        lintel.position.set(0, 4.2 + (h - 4.2) / 2 + 0.3, d / 2);
        g.add(lintel);

        // Oeste y Este con ventanas
        for (const sx of [-w / 2, w / 2]) {
            const side = new THREE.Mesh(new THREE.BoxGeometry(0.55, h, d), wallMat);
            side.position.set(sx, h / 2 + 0.3, 0);
            side.castShadow = true;
            g.add(side);
            this._col(origin, sx, h / 2, 0, 0.65, h, d);

            const win = new THREE.Mesh(new THREE.PlaneGeometry(d - 3.5, 2.2), this.materials.get("windowLit"));
            win.position.set(sx + (sx > 0 ? 0.32 : -0.32), 4.2, 0);
            win.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
            g.add(win);
        }

        // Techo con nieve y luz interior
        const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 1.2, 0.45, d + 1.2), this.materials.get(roofColorKey));
        roof.position.y = h + 0.5;
        roof.castShadow = true;
        g.add(roof);
        this._roofMeshes.push(roof);

        const snow = new THREE.Mesh(new THREE.BoxGeometry(w + 1.4, 0.4, d + 1.4), this.materials.get("snowCap"));
        snow.position.y = h + 0.9;
        g.add(snow);
        this._roofMeshes.push(snow);

        const lightPanel = new THREE.Mesh(
            new THREE.BoxGeometry(2.6, 0.18, 0.8),
            this.materials.get("lampGlow")
        );
        lightPanel.position.set(0, h - 0.25, 0);
        g.add(lightPanel);

        this.lightPool?.registerEmitter({
            position: new THREE.Vector3(origin.x, origin.y + h - 1.0, origin.z),
            color: 0xffdfb0,
            intensity: 16,
            distance: 18
        });

        this.group.add(g);
        return g;
    }

    _col(origin, lx, ly, lz, w, h, d) {
        if (!this.collisionWorld) return;
        this.collisionWorld.addBoxColliderCenter(origin.x + lx, origin.y + ly, origin.z + lz, w, h, d);
    }

    /**
     * Pequeña 1: Panadería Piloto & Sala de Degustación (Meseta Central).
     */
    _buildBakeryPilot(origin = this.config.smallFactories.bakeryPilot.position) {
        const g = this._buildSmallShell(origin, "brick", "christmasRed");

        // Horno artesanal al fondo
        const oven = new THREE.Mesh(new THREE.BoxGeometry(4.2, 3.2, 2.2), this.materials.get("rock"));
        oven.position.set(0, 1.8, -3.8);
        g.add(oven);
        const mouth = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.2, 0.2), this.materials.get("ovenGlow"));
        mouth.position.set(0, 1.5, -2.65);
        g.add(mouth);

        // Mostrador con panetones muestra
        const counter = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.1, 1.4), this.materials.get("cabinWood"));
        counter.position.set(-2.5, 0.85, 0.2);
        g.add(counter);

        for (let i = 0; i < 3; i++) {
            const p = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.32, 0.55, 10), this.materials.get("panettoneBaked"));
            p.position.set(-4.0 + i * 1.4, 1.65, 0.2);
            g.add(p);
        }

        // Mesita redonda y sillas de degustación
        const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.14, 14), this.materials.get("cabinWood"));
        tableTop.position.set(3.4, 1.05, 1.2);
        g.add(tableTop);
        const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.25, 0.9, 8), this.materials.get("darkSteel"));
        tableLeg.position.set(3.4, 0.6, 1.2);
        g.add(tableLeg);

        if (this.collisionWorld) {
            this.collisionWorld.addInteractable(
                new THREE.Vector3(origin.x - 2.0, origin.y + 1.5, origin.z + 1.5),
                4.0,
                "Panadería Piloto: Degustar Panetón recién horneado",
                () => "🥐 ¡Panetón artesanal tibio con pasas y frutas confitadas!"
            );
        }
    }

    /**
     * Pequeña 2: Estación de Empaque de Regalos Especiales (Meseta Norte).
     */
    _buildGiftPackingStation(origin = this.config.smallFactories.giftPacking.position) {
        const g = this._buildSmallShell(origin, "steel", "christmasGreen");

        // Mesa larga de empaque central
        const table = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.0, 2.2), this.materials.get("cabinWood"));
        table.position.set(0, 0.85, -0.5);
        g.add(table);
        this._col(origin, 0, 1.0, -0.5, 7.2, 1.4, 2.2);

        // Cajas de regalo doradas y rojas sobre la mesa
        for (let i = -2; i <= 2; i++) {
            const mat = i % 2 === 0
                ? this.materials.getPanettoneBox(i + 2)
                : this.materials.get("gold");
            const box = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 0.85), mat);
            box.position.set(i * 1.3, 1.75, -0.5);
            g.add(box);
        }

        // Estantería trasera de listones y cajas
        const rack = new THREE.Mesh(new THREE.BoxGeometry(9.0, 3.8, 1.2), this.materials.get("darkSteel"));
        rack.position.set(0, 2.2, -4.4);
        g.add(rack);
        this.collisionWorld?.addInteractable(
            new THREE.Vector3(origin.x, origin.y + 1.6, origin.z + 1.8),
            4.0,
            "Empaque de regalos: preparar una tanda",
            () => "🎁 Estación lista para envolver la siguiente tanda de panetones."
        );
    }

    /**
     * Pequeña 3: Subestación Eléctrica y Calderas (Meseta Silos Noroeste).
     */
    _buildPowerSubstation(origin = this.config.smallFactories.powerSubstation.position) {
        const g = this._buildSmallShell(origin, "darkSteel", "steel");

        // 2 Generadores con bobinas de cobre y rotores animados
        for (const gx of [-3.0, 3.0]) {
            const gen = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 2.8, 12), this.materials.get("gold"));
            gen.rotation.z = Math.PI / 2;
            gen.position.set(gx, 1.8, -1.8);
            g.add(gen);
            this._col(origin, gx, 1.8, -1.8, 3.0, 2.8, 2.6);

            const rotor = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.2, 0.35), this.materials.get("stainless"));
            rotor.position.set(gx + 1.6, 1.8, -1.8);
            g.add(rotor);
            this._rotors.push(rotor);
        }

        // Tablero eléctrico con indicadores LED
        const panel = new THREE.Mesh(new THREE.BoxGeometry(6.5, 2.6, 0.7), this.materials.get("steel"));
        panel.position.set(0, 1.6, -4.5);
        g.add(panel);
        this.collisionWorld?.addInteractable(
            new THREE.Vector3(origin.x, origin.y + 1.6, origin.z - 3.2),
            3.5,
            "Subestación: revisar generadores",
            () => "⚡ Generadores sincronizados y suministro estable para las fábricas."
        );
    }

    /**
     * Pequeña 4: Taller Central de Mantenimiento y Robótica (Meseta Sureste).
     */
    _buildRoboticsWorkshop(origin = this.config.smallFactories.roboticsWorkshop.position) {
        const g = this._buildSmallShell(origin, "steel", "gold");

        // Plataforma circular de recarga de robots
        this._robotChargerGlow = new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            emissive: new THREE.Color(0x06b6d4),
            emissiveIntensity: 1.8
        });
        const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.2, 20), this._robotChargerGlow);
        pad.position.set(0, 0.42, 0);
        g.add(pad);

        // Bancos de herramientas y gabinete
        const bench = new THREE.Mesh(new THREE.BoxGeometry(6.5, 1.1, 1.4), this.materials.get("darkSteel"));
        bench.position.set(0, 0.85, -4.2);
        g.add(bench);

        const toolCab = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.8, 1.1), this.materials.get("christmasRed"));
        toolCab.position.set(-4.6, 1.7, -4.0);
        g.add(toolCab);
        this.collisionWorld?.addInteractable(
            new THREE.Vector3(origin.x, origin.y + 1.0, origin.z),
            3.8,
            "Taller de robótica: activar cargador",
            () => {
                this._chargerActive = !this._chargerActive;
                return this._chargerActive
                    ? "🤖 Plataforma de carga activada."
                    : "🤖 Plataforma de carga en espera.";
            }
        );
    }

    /**
     * Pequeña Nueva 5: Torre Observatorio y Radar Meteorológico Alpino.
     */
    _buildObservatoryTower(origin) {
        const g = this._buildSmallShell(origin, "steel", "darkSteel");

        const dome = new THREE.Mesh(
            new THREE.SphereGeometry(3.8, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
            this.materials.get("stainless")
        );
        dome.position.set(0, 8.2, 0);
        g.add(dome);

        const dish = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.2, 0.3), this.materials.get("gold"));
        dish.position.set(0, 12.6, 0);
        g.add(dish);
        this._rotors.push(dish);

        const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.5, 1.5), this.materials.get("cyanLed"));
        consoleBox.position.set(0, 1.1, -3.5);
        g.add(consoleBox);

        this.collisionWorld?.addInteractable(
            new THREE.Vector3(origin.x, origin.y + 1.4, origin.z),
            4.2,
            "Torre Observatorio Alpino: Leer clima de cumbres",
            () => "📡 Radar activo: -6 °C en cumbres, viento alpino moderado."
        );
    }

    /**
     * Pequeña Nueva 6: Taller de Envolturas, Lazos y Cajas Navideñas.
     */
    _buildWrappingLab(origin) {
        const g = this._buildSmallShell(origin, "brick", "christmasRed");

        const table = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.1, 2.2), this.materials.get("cabinWood"));
        table.position.set(0, 0.9, -2.5);
        g.add(table);

        for (let i = 0; i < 5; i++) {
            const box = new THREE.Mesh(
                new THREE.BoxGeometry(0.95, 0.95, 0.95),
                this.materials.getPanettoneBox(i)
            );
            box.position.set(-2.4 + i * 1.2, 1.92, -2.5);
            g.add(box);
        }

        this.collisionWorld?.addInteractable(
            new THREE.Vector3(origin.x, origin.y + 1.2, origin.z),
            4.0,
            "Taller de Envolturas y Lazos: Inspeccionar regalos",
            () => "🎀 Miles de lazos dorados y cajas listas para el Trineo de Santa."
        );
    }

    setRoofXRay(enabled) {
        for (const m of this._roofMeshes) {
            m.visible = !enabled;
        }
    }

    update(dt, elapsedTime) {
        for (const r of this._rotors) {
            r.rotation.x += dt * 7.0;
        }
        if (this._robotChargerGlow) {
            this._robotChargerGlow.emissiveIntensity = this._chargerActive
                ? 1.1 + Math.sin(elapsedTime * 3.0) * 0.7
                : 0.18;
        }
    }
}
