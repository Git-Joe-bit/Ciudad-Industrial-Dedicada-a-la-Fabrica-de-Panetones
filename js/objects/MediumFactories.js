import * as THREE from "three";

/**
 * 3 Fábricas Medianas 100% explorables por dentro (POO):
 * 1) Planta de Molienda, Silos y Energía (Meseta Noroeste)
 * 2) Bodega Logística, Frigorífico y Muelles (Meseta Este)
 * 3) Planta de Frutas Confitadas y Chocolatería (Meseta Sureste)
 */
export class MediumFactories {
    constructor(config, materialManager, collisionWorld, lightPool = null) {
        this.config = config;
        this.materials = materialManager;
        this.collisionWorld = collisionWorld;
        this.lightPool = lightPool;

        this.group = new THREE.Group();
        this.group.name = "MediumFactories";

        this._chimneyWorldPositions = [];
        this._coolingFans = [];
        this._agitators = [];
        this._roofMeshes = [];
    }

    build() {
        this._buildSilosAndMillingPlant(this.config.mediumFactories.silosPlant.position);
        this._buildExportWarehouse(this.config.mediumFactories.warehouse.position);
        this._buildChocolaterieAndFruitPlant(this.config.mediumFactories.chocolaterie.position);
        for (const extra of this.config.mediumFactories.extras || []) {
            if (extra.type === "silosPlant") this._buildSilosAndMillingPlant(extra.position);
            else if (extra.type === "warehouse") this._buildExportWarehouse(extra.position);
            else if (extra.type === "cocoaRefinery") this._buildCocoaRefinery(extra.position);
            else if (extra.type === "hydroThermalPlant") this._buildHydroThermalPlant(extra.position);
            else this._buildChocolaterieAndFruitPlant(extra.position);
        }
        return this.group;
    }

    _buildExplorableHall(origin, width, height, depth, wallMatKey, doorSide = "south") {
        const g = new THREE.Group();
        g.position.set(origin.x, origin.y, origin.z);

        const floor = new THREE.Mesh(
            new THREE.BoxGeometry(width + 1.5, 0.45, depth + 1.5),
            this.materials.get("factoryFloor")
        );
        floor.position.y = 0.22;
        floor.receiveShadow = true;
        g.add(floor);
        if (this.collisionWorld) {
            this.collisionWorld.addWalkableBox(
                origin.x - (width + 1.5) / 2,
                origin.x + (width + 1.5) / 2,
                origin.y + 0.445,
                origin.z - (depth + 1.5) / 2,
                origin.z + (depth + 1.5) / 2
            );
        }

        const wallMat = this.materials.get(wallMatKey);
        const halfW = width / 2;
        const halfD = depth / 2;

        // Muros Norte y Sur (dejando portón de 7m abierto en el lado indicado)
        for (const side of ["north", "south"]) {
            const z = side === "north" ? -halfD : halfD;
            if (side === doorSide) {
                const segW = (width - 7) / 2;
                for (const sx of [-(3.5 + segW / 2), 3.5 + segW / 2]) {
                    const wall = new THREE.Mesh(new THREE.BoxGeometry(segW, height, 0.7), wallMat);
                    wall.position.set(sx, height / 2 + 0.4, z);
                    wall.castShadow = true;
                    g.add(wall);
                    this._addCol(origin, sx, height / 2, z, segW, height, 0.8);
                }
                const lintel = new THREE.Mesh(new THREE.BoxGeometry(7.2, height - 5.5, 0.75), wallMat);
                lintel.position.set(0, 5.5 + (height - 5.5) / 2 + 0.4, z);
                g.add(lintel);
            } else {
                const wall = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.7), wallMat);
                wall.position.set(0, height / 2 + 0.4, z);
                wall.castShadow = true;
                g.add(wall);
                this._addCol(origin, 0, height / 2, z, width, height, 0.8);
            }
        }

        // Muros Oeste y Este con ventanales
        for (const sx of [-halfW, halfW]) {
            const wall = new THREE.Mesh(new THREE.BoxGeometry(0.7, height, depth), wallMat);
            wall.position.set(sx, height / 2 + 0.4, 0);
            wall.castShadow = true;
            g.add(wall);
            this._addCol(origin, sx, height / 2, 0, 0.8, height, depth);

            const win = new THREE.Mesh(new THREE.PlaneGeometry(depth - 4, 3.2), this.materials.get("windowLit"));
            win.position.set(sx + (sx > 0 ? 0.4 : -0.4), height * 0.62, 0);
            win.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
            g.add(win);
        }

        // Techo nevado + luz interior
        const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 1.4, 0.5, depth + 1.4), this.materials.get("darkSteel"));
        roof.position.y = height + 0.65;
        roof.castShadow = true;
        g.add(roof);
        this._roofMeshes.push(roof);

        const snow = new THREE.Mesh(new THREE.BoxGeometry(width + 1.7, 0.45, depth + 1.7), this.materials.get("snowCap"));
        snow.position.y = height + 1.1;
        g.add(snow);
        this._roofMeshes.push(snow);

        // Reservas interiores de panetones (sin empaquetar en carritos + cajas empaquetadas)
        const bakeDome = new THREE.SphereGeometry(0.32, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.65);
        const trays = new THREE.InstancedMesh(bakeDome, this.materials.get("panettoneBaked"), 12);
        const dmy = new THREE.Object3D();
        for (let i = 0; i < 12; i++) {
            dmy.position.set(width * 0.25 + (i % 4 - 1.5) * 0.78, 1.35 + Math.floor(i / 4) * 0.7, -depth * 0.25);
            dmy.updateMatrix();
            trays.setMatrixAt(i, dmy.matrix);
        }
        trays.instanceMatrix.needsUpdate = true;
        g.add(trays);

        const trayShelf = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.5, 1.4), this.materials.get("stainless"));
        trayShelf.position.set(width * 0.25, 1.5, -depth * 0.25);
        g.add(trayShelf);

        const lightPanel = new THREE.Mesh(
            new THREE.BoxGeometry(4.0, 0.2, 1.2),
            this.materials.get("lampGlow")
        );
        lightPanel.position.set(0, height - 0.3, 0);
        g.add(lightPanel);

        this.lightPool?.registerEmitter({
            position: new THREE.Vector3(origin.x, origin.y + height - 1.5, origin.z),
            color: 0xffdfb0,
            intensity: 24,
            distance: 28
        });

        this.group.add(g);
        return g;
    }

    _addCol(origin, lx, ly, lz, w, h, d) {
        if (!this.collisionWorld) return;
        this.collisionWorld.addBoxColliderCenter(origin.x + lx, origin.y + ly, origin.z + lz, w, h, d);
    }

    /**
     * Mediana 1: Planta de Molienda, Silos y Calderas (Meseta Noroeste).
     */
    _buildSilosAndMillingPlant(origin = this.config.mediumFactories.silosPlant.position) {
        const g = this._buildExplorableHall(origin, 22, 12, 18, "steel", "south");

        // Interior: 4 molinos de harina + tolvas + sacos apilados
        for (let i = 0; i < 4; i++) {
            const mx = -6 + i * 4;
            const mill = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 3.4, 12), this.materials.get("stainless"));
            mill.position.set(mx, 2.1, -3.5);
            g.add(mill);
            this._addCol(origin, mx, 2.1, -3.5, 2.4, 3.5, 2.4);

            const ag = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.25, 0.25), this.materials.get("gold"));
            ag.position.set(mx, 4.0, -3.5);
            g.add(ag);
            this._agitators.push(ag);
        }

        // Pallets de sacos de harina (color crema) en el interior Oeste
        const sackMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.9 });
        for (let r = 0; r < 3; r++) {
            for (let c = 0; c < 3; c++) {
                const sack = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 0.75), sackMat);
                sack.position.set(-7 + c * 1.2, 0.75 + r * 0.58, 4.0);
                g.add(sack);
            }
        }

        // Exterior: 6 Silos gigantes al Oeste de la nave
        for (let row = 0; row < 2; row++) {
            for (let col = 0; col < 3; col++) {
                const sx = -18 - col * 5.2;
                const sz = -4 + row * 7.5;
                const h = 18 + (col % 2) * 2.5;
                const cyl = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, h, 16), this.materials.get("stainless"));
                cyl.position.set(sx, h / 2 + 0.4, sz);
                cyl.castShadow = true;
                g.add(cyl);

                const cap = new THREE.Mesh(
                    new THREE.SphereGeometry(2.2, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
                    this.materials.get("snowCap")
                );
                cap.position.set(sx, h + 0.4, sz);
                g.add(cap);
            }
        }

        // 2 Chimeneas altas con humo
        for (const cx of [-4, 4]) {
            const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.4, 22, 12), this.materials.get("darkSteel"));
            ch.position.set(cx, 11.4, -10.5);
            ch.castShadow = true;
            g.add(ch);
            this._chimneyWorldPositions.push(new THREE.Vector3(origin.x + cx, origin.y + 22.8, origin.z - 10.5));
        }

        if (this.collisionWorld) {
            this.collisionWorld.addInteractable(
                new THREE.Vector3(origin.x, origin.y + 2, origin.z + 2),
                5.0,
                "Planta de Molienda: Inspeccionar Silos",
                () => "🌾 Silos al 94% de capacidad — Molienda de harina activa."
            );
        }
    }

    /**
     * Mediana 2: Bodega Logística y Frigorífico (Meseta Este).
     */
    _buildExportWarehouse(origin = this.config.mediumFactories.warehouse.position) {
        const hub = this.config.logistics.yardCenter;
        const isMainHub = Math.hypot(origin.x - hub.x, origin.z - hub.z) < 46;
        const width = isMainHub ? 44 : 32;
        const height = isMainHub ? 17 : 14;
        const depth = isMainHub ? 28 : 22;
        const g = this._buildExplorableHall(origin, width, height, depth, "steel", "south");

        // Racks altos en varias naves; la bodega principal guarda 60 cajas visibles.
        const rackXs = isMainHub ? [-15, -5, 5, 15] : [-10, 10];
        for (const rx of rackXs) {
            for (const levelY of [0.8, 3.2, 5.6]) {
                const shelf = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.2, depth - 8), this.materials.get("darkSteel"));
                shelf.position.set(rx, levelY, -1);
                g.add(shelf);
                for (let bi = 0; bi < 5; bi++) {
                    const bz = -depth * 0.31 + bi * ((depth - 8) / 5);
                    const box = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.35, 1.35), this.materials.getPanettoneBox(bi));
                    box.position.set(rx, levelY + 0.78, bz);
                    g.add(box);
                }
            }
            this._addCol(origin, rx, 3.4, -1, 4.0, 6.6, depth - 8);
        }

        // Escritorio de despacho y ventiladores industriales en la cubierta.
        const desk = new THREE.Mesh(new THREE.BoxGeometry(4.5, 1.0, 1.4), this.materials.get("cabinWood"));
        desk.position.set(0, 0.9, -depth * 0.36);
        g.add(desk);

        for (const fx of [-12, 0, 12]) {
            const housing = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.9, 12), this.materials.get("darkSteel"));
            housing.position.set(fx, height - 2.4, 0);
            g.add(housing);

            const fan = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.35), this.materials.get("gold"));
            fan.position.set(fx, height - 1.8, 0);
            g.add(fan);
            this._coolingFans.push(fan);
        }

        if (isMainHub) {
            // Muelle techado con marca legible desde la vista panorÃ¡mica.
            const canopy = new THREE.Mesh(new THREE.BoxGeometry(12, 0.65, 4.8), this.materials.get("christmasRed"));
            canopy.position.set(0, 8.2, depth / 2 + 1.8);
            canopy.castShadow = true;
            g.add(canopy);
            for (const sx of [-5.3, 5.3]) {
                const post = new THREE.Mesh(new THREE.BoxGeometry(0.6, 7.6, 0.6), this.materials.get("gold"));
                post.position.set(sx, 4.1, depth / 2 + 3.7);
                g.add(post);
            }

            const signCanvas = document.createElement("canvas");
            signCanvas.width = 1024;
            signCanvas.height = 256;
            const ctx = signCanvas.getContext("2d");
            ctx.fillStyle = "#10243a";
            ctx.fillRect(0, 0, signCanvas.width, signCanvas.height);
            ctx.strokeStyle = "#fbbf24";
            ctx.lineWidth = 14;
            ctx.strokeRect(8, 8, signCanvas.width - 16, signCanvas.height - 16);
            ctx.fillStyle = "#fff7d6";
            ctx.textAlign = "center";
            ctx.font = "bold 68px sans-serif";
            ctx.fillText("ALMACÉN PANETONERO", 512, 112);
            ctx.font = "bold 38px sans-serif";
            ctx.fillStyle = "#fbbf24";
            ctx.fillText("CENTRO DE DISTRIBUCIÓN · CÁMARA FRÍA", 512, 190);
            const signTex = new THREE.CanvasTexture(signCanvas);
            signTex.colorSpace = THREE.SRGBColorSpace;
            const sign = new THREE.Mesh(
                new THREE.PlaneGeometry(25, 6.25),
                new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
            );
            sign.position.set(0, height - 3.2, depth / 2 + 0.42);
            g.add(sign);

            // PalÃ©s de las tres marcas apilados en el patio de carga.
            for (let stack = 0; stack < 5; stack++) {
                const sx = -17 + stack * 8.5;
                for (let tier = 0; tier < 3; tier++) {
                    const box = new THREE.Mesh(
                        new THREE.BoxGeometry(2.0, 1.8, 1.8),
                        this.materials.getPanettoneBox((stack + tier) % 3)
                    );
                    box.position.set(sx, 0.95 + tier * 1.82, depth / 2 + 8.2 + (stack % 2) * 2.1);
                    box.rotation.y = (stack % 2) * 0.22;
                    box.castShadow = true;
                    g.add(box);
                }
            }
        }
    }

    /**
     * Mediana 3: Planta de Frutas Confitadas y Chocolatería (Meseta Sureste).
     */
    _buildChocolaterieAndFruitPlant(origin = this.config.mediumFactories.chocolaterie.position) {
        const g = this._buildExplorableHall(origin, 22, 11.5, 16, "brick", "south");

        // Interior: 3 tanques calientes de chocolate y almíbar con agitadores
        const chocoMat = new THREE.MeshStandardMaterial({ color: this.config.palette.chocolate, roughness: 0.25 });
        for (let i = 0; i < 3; i++) {
            const tx = -6 + i * 6;
            const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 3.2, 16), this.materials.get("gold"));
            tank.position.set(tx, 2.0, -4.2);
            g.add(tank);

            const pool = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.2, 14), chocoMat);
            pool.position.set(tx, 3.58, -4.2);
            g.add(pool);

            const ag = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.22, 0.25), this.materials.get("stainless"));
            ag.position.set(tx, 3.78, -4.2);
            g.add(ag);
            this._agitators.push(ag);

            this._addCol(origin, tx, 2.0, -4.2, 3.4, 3.8, 3.4);
        }

        // Mesa seleccionadora con bandejas de frutas confitadas (colores vivos)
        const table = new THREE.Mesh(new THREE.BoxGeometry(10, 1.1, 2.6), this.materials.get("stainless"));
        table.position.set(0, 0.95, 2.2);
        g.add(table);
        this._addCol(origin, 0, 1.0, 2.2, 10, 1.6, 2.6);

        const fruitColors = [0xef4444, 0x22c55e, 0xf97316, 0xfacc15];
        for (let i = 0; i < 12; i++) {
            const fruit = new THREE.Mesh(
                new THREE.SphereGeometry(0.28, 8, 8),
                new THREE.MeshStandardMaterial({ color: fruitColors[i % fruitColors.length], roughness: 0.3 })
            );
            fruit.position.set(-4.2 + i * 0.76, 1.65, 2.2 + ((i % 2) - 0.5) * 0.8);
            g.add(fruit);
        }

        // Chimenea dulce
        const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.2, 17, 10), this.materials.get("christmasRed"));
        ch.position.set(-7, 8.9, -9.2);
        g.add(ch);
        this._chimneyWorldPositions.push(new THREE.Vector3(origin.x - 7, origin.y + 17.8, origin.z - 9.2));

        if (this.collisionWorld) {
            this.collisionWorld.addInteractable(
                new THREE.Vector3(origin.x, origin.y + 2, origin.z + 1),
                4.5,
                "Chocolatería y Confitería: Probar receta navideña",
                () => "🍫 Mezcla de chocolate alpino y frutas confitadas a 42 °C."
            );
        }
    }

    /**
     * Mediana Nueva 4: Refinería Real de Cacao, Vainilla y Especias Navideñas.
     */
    _buildCocoaRefinery(origin) {
        const g = this._buildExplorableHall(origin, 26, 12.5, 18, "brick", "south");

        for (let i = 0; i < 4; i++) {
            const tx = -8.4 + i * 5.6;
            const kettle = new THREE.Mesh(
                new THREE.CylinderGeometry(1.75, 1.45, 4.2, 16),
                this.materials.get("gold")
            );
            kettle.position.set(tx, 2.4, -4.4);
            kettle.castShadow = true;
            g.add(kettle);

            const ag = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.24, 0.28), this.materials.get("stainless"));
            ag.position.set(tx, 4.7, -4.4);
            g.add(ag);
            this._agitators.push(ag);
            this._addCol(origin, tx, 2.4, -4.4, 3.6, 4.8, 3.6);
        }

        const dome = new THREE.Mesh(
            new THREE.SphereGeometry(4.2, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
            this.materials.get("gold")
        );
        dome.position.set(0, 13.6, 0);
        g.add(dome);

        const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.35, 19, 12), this.materials.get("darkSteel"));
        ch.position.set(9.2, 9.8, -10);
        g.add(ch);
        this._chimneyWorldPositions.push(new THREE.Vector3(origin.x + 9.2, origin.y + 19.6, origin.z - 10));

        this.collisionWorld?.addInteractable(
            new THREE.Vector3(origin.x, origin.y + 2, origin.z + 2),
            5.0,
            "Refinería Real del Cacao: Inspeccionar calderas aromáticas",
            () => "☕ ¡Cacao tostado, canela y vainilla listos para la masa navideña!"
        );
    }

    /**
     * Mediana Nueva 5: Central Hidro-Térmica del Glaciar.
     */
    _buildHydroThermalPlant(origin) {
        const g = this._buildExplorableHall(origin, 26, 12.0, 18, "steel", "south");

        const cryoMat = new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            emissive: new THREE.Color(0x0284c7),
            emissiveIntensity: 1.15,
            roughness: 0.18
        });

        for (const tx of [-6.0, 6.0]) {
            const turbine = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.6, 4.5, 18), cryoMat);
            turbine.position.set(tx, 2.6, -2.5);
            g.add(turbine);

            const fan = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.25, 0.6), this.materials.get("stainless"));
            fan.position.set(tx, 5.2, -2.5);
            g.add(fan);
            this._coolingFans.push(fan);
            this._addCol(origin, tx, 2.6, -2.5, 5.2, 5.4, 5.2);
        }

        for (const fx of [-6.5, 6.5]) {
            const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.9, 5.2, 14), this.materials.get("concrete"));
            tower.position.set(fx, 15.6, 0);
            g.add(tower);
            const roofFan = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.18, 0.5), this.materials.get("cyanLed"));
            roofFan.position.set(fx, 18.4, 0);
            g.add(roofFan);
            this._coolingFans.push(roofFan);
        }

        this.collisionWorld?.addInteractable(
            new THREE.Vector3(origin.x, origin.y + 2, origin.z + 2),
            5.0,
            "Central Hidro-Térmica: Regular presión glaciar",
            () => "❄️ Energía geotérmica e hidráulica abasteciendo las megaplantas."
        );
    }

    setRoofXRay(enabled) {
        for (const m of this._roofMeshes) {
            m.visible = !enabled;
        }
    }

    getChimneyWorldPositions() {
        return this._chimneyWorldPositions;
    }

    update(dt) {
        for (const fan of this._coolingFans) {
            fan.rotation.y += dt * 4.5;
        }
        for (const ag of this._agitators) {
            ag.rotation.y += dt * 2.8;
        }
    }
}
