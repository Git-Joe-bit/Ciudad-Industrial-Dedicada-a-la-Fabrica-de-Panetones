import * as THREE from "three";

/**
 * Plazoleta Invernal Navideña (POO):
 * - Pista de patinaje sobre hielo con muñecos patinando
 * - Kioscos de chocolate caliente y panetón artesanal interactivos
 * - Muñecos de nieve con bufanda y nariz de zanahoria
 * - Arcos luminosos navideños sobre los senderos
 */
export class WinterPlazaDecor {
    constructor(config, materialManager, collisionWorld) {
        this.config = config;
        this.materials = materialManager;
        this.collisionWorld = collisionWorld;

        this.group = new THREE.Group();
        this.group.name = "WinterPlazaDecor";

        this._skaters = [];
        this._nightLights = [];
        this._rinkCenter = new THREE.Vector3(
            config.winterPlaza.rinkCenter.x,
            config.winterPlaza.rinkCenter.y,
            config.winterPlaza.rinkCenter.z
        );
    }

    build() {
        this._buildIceRink();
        for (const k of this.config.winterPlaza.kiosks) {
            this._buildKiosk(k);
        }
        for (const s of this.config.winterPlaza.snowmen) {
            this._buildSnowman(s.x, s.y, s.z, s.rotY, false);
        }
        for (const a of this.config.winterPlaza.lightArches) {
            this._buildLightArch(a.x, a.y, a.z, a.rotY);
        }
        return this.group;
    }

    _buildIceRink() {
        const rc = this._rinkCenter;
        const g = new THREE.Group();
        g.position.set(rc.x, rc.y, rc.z);

        // Borde de madera
        const rim = new THREE.Mesh(
            new THREE.CylinderGeometry(8.6, 8.8, 0.45, 28),
            this.materials.get("cabinWood")
        );
        rim.position.y = 0.22;
        rim.receiveShadow = true;
        g.add(rim);

        // Superficie brillante de hielo
        const iceMat = new THREE.MeshStandardMaterial({
            color: 0xdbeafe,
            roughness: 0.08,
            metalness: 0.25
        });
        const ice = new THREE.Mesh(new THREE.CylinderGeometry(8.1, 8.1, 0.48, 28), iceMat);
        ice.position.y = 0.24;
        ice.receiveShadow = true;
        g.add(ice);

        // 3 Patinadores girando alegremente sobre el hielo
        for (let i = 0; i < 3; i++) {
            const skater = this._createSnowmanMesh(0.75);
            this.group.add(skater);
            this._skaters.push({
                mesh: skater,
                radius: 2.8 + i * 1.8,
                speed: (0.75 - i * 0.14) * (i % 2 === 0 ? 1 : -1),
                phase: i * 2.1
            });
        }

        this.group.add(g);

        this.collisionWorld?.addInteractable(
            rc.clone().add(new THREE.Vector3(0, 1.5, 0)),
            9.5,
            "Pista de Patinaje Invernal: Ver espectáculo sobre hielo",
            () => "⛸️ ¡Pista de hielo alpina abierta! Disfruta del patinaje navideño."
        );
    }

    _buildKiosk(spec) {
        const g = new THREE.Group();
        g.position.set(spec.x, spec.y, spec.z);
        g.rotation.y = spec.rotY;

        const base = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.1, 2.8), this.materials.get("cabinWood"));
        base.position.y = 0.55;
        base.castShadow = true;
        g.add(base);

        const postGeo = new THREE.CylinderGeometry(0.1, 0.1, 2.4, 6);
        for (const px of [-1.7, 1.7]) {
            for (const pz of [-1.2, 1.2]) {
                const post = new THREE.Mesh(postGeo, this.materials.get("trunk"));
                post.position.set(px, 2.1, pz);
                g.add(post);
            }
        }

        const roof = new THREE.Mesh(
            new THREE.ConeGeometry(3.1, 1.5, 4),
            this.materials.get(spec.type === "cocoa" ? "christmasRed" : "christmasGreen")
        );
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 3.9;
        roof.castShadow = true;
        g.add(roof);

        const snow = new THREE.Mesh(new THREE.ConeGeometry(2.6, 0.7, 4), this.materials.get("snowCap"));
        snow.rotation.y = Math.PI / 4;
        snow.position.y = 4.35;
        g.add(snow);

        // Objetos encima del mostrador (tazas o panetón)
        if (spec.type === "cocoa") {
            for (const tx of [-0.7, 0, 0.7]) {
                const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.32, 8), this.materials.get("christmasRed"));
                mug.position.set(tx, 1.26, 0.5);
                g.add(mug);
            }
        } else {
            const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.3, 0.5, 10), this.materials.get("panettoneBaked"));
            pan.position.set(0, 1.35, 0.4);
            g.add(pan);
        }

        const lanternBulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), this.materials.get("lampGlow"));
        lanternBulb.position.set(0, 2.7, 0.2);
        g.add(lanternBulb);
        this._nightLights.push(lanternBulb);

        this.group.add(g);

        this.collisionWorld?.addBoxColliderCenter(spec.x, spec.y + 1.2, spec.z, 3.8, 2.8, 2.8);
        this.collisionWorld?.addInteractable(
            new THREE.Vector3(spec.x, spec.y + 1.4, spec.z),
            4.5,
            spec.type === "cocoa" ? "Kiosco: Tomar Chocolate Caliente" : "Kiosco: Probar Panetón Artesanal",
            () => spec.type === "cocoa"
                ? "☕ ¡Chocolate caliente alpino servido para combatir el frío!"
                : "🍞 ¡Panetón artesanal recién salido del horno!"
        );
    }

    _createSnowmanMesh(scale = 1) {
        const g = new THREE.Group();
        g.scale.setScalar(scale);

        const snow = this.materials.get("snowCap");
        const dark = this.materials.get("darkSteel");

        const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.65, 12, 10), snow);
        b1.position.y = 0.6;
        b1.castShadow = true;
        const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), snow);
        b2.position.y = 1.45;
        b2.castShadow = true;
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), snow);
        head.position.y = 2.08;
        head.castShadow = true;
        g.add(b1, b2, head);

        // Bufanda roja
        const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.08, 6, 14), this.materials.get("christmasRed"));
        scarf.rotation.x = Math.PI / 2;
        scarf.position.y = 1.82;
        g.add(scarf);

        // Sombrero
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.07, 10), dark);
        brim.position.y = 2.38;
        const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.42, 10), dark);
        crown.position.y = 2.6;
        g.add(brim, crown);

        // Nariz de zanahoria
        const nose = new THREE.Mesh(
            new THREE.ConeGeometry(0.07, 0.34, 6),
            new THREE.MeshStandardMaterial({ color: 0xf97316 })
        );
        nose.rotation.x = Math.PI / 2;
        nose.position.set(0, 2.08, 0.42);
        g.add(nose);

        return g;
    }

    _buildSnowman(x, y, z, rotY) {
        const sm = this._createSnowmanMesh(1.0);
        sm.position.set(x, y, z);
        sm.rotation.y = rotY;
        this.group.add(sm);
    }

    _buildLightArch(x, y, z, rotY) {
        const g = new THREE.Group();
        g.position.set(x, y, z);
        g.rotation.y = rotY;

        const archCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-3.4, 0, 0),
            new THREE.Vector3(-3.0, 4.2, 0),
            new THREE.Vector3(0, 5.2, 0),
            new THREE.Vector3(3.0, 4.2, 0),
            new THREE.Vector3(3.4, 0, 0)
        ]);
        const arch = new THREE.Mesh(
            new THREE.TubeGeometry(archCurve, 22, 0.16, 8, false),
            this.materials.get("christmasGreen")
        );
        g.add(arch);

        const bulbGeo = new THREE.SphereGeometry(0.18, 8, 8);
        for (let i = 1; i < 10; i++) {
            const pt = archCurve.getPoint(i / 10);
            const bulb = new THREE.Mesh(bulbGeo, this.materials.get("lampGlow"));
            bulb.position.copy(pt);
            g.add(bulb);
            this._nightLights.push(bulb);
        }

        this.group.add(g);
    }

    update(_dt, elapsedTime, nightFactor = 0) {
        const nightBlend = THREE.MathUtils.smoothstep(nightFactor, 0.18, 0.42);
        for (const light of this._nightLights) light.visible = nightBlend > 0.02;

        for (const sk of this._skaters) {
            const a = elapsedTime * sk.speed + sk.phase;
            const x = this._rinkCenter.x + Math.cos(a) * sk.radius;
            const z = this._rinkCenter.z + Math.sin(a) * sk.radius;
            sk.mesh.position.set(x, this._rinkCenter.y + 0.45, z);
            sk.mesh.rotation.y = -a + (sk.speed > 0 ? 0 : Math.PI);
        }
    }
}
