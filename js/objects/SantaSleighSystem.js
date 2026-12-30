import * as THREE from "three";

/**
 * Trineo de Santa Claus con yunta de 6 renos articulados (POO).
 * Vuela entre las montañas y cumbres de la ciudad dejando un rastro mágico de partículas
 * y soltando cajas de regalos / panetones hacia la nieve.
 */
export class SantaSleighSystem {
    constructor(config, materialManager, textureFactory, terrainBuilder) {
        this.config = config;
        this.materials = materialManager;
        this.textures = textureFactory;
        this.terrain = terrainBuilder;

        this.group = new THREE.Group();
        this.group.name = "SantaSleighSystem";

        const pts = (config.santaSleigh?.flightPoints || [
            { x: -340, y: 112, z: -260 },
            { x: -120, y: 92, z: -180 },
            { x: 140, y: 105, z: -220 },
            { x: 340, y: 118, z: -60 },
            { x: 260, y: 96, z: 180 },
            { x: 40, y: 88, z: 240 },
            { x: -220, y: 104, z: 220 },
            { x: -380, y: 120, z: 20 }
        ]).map((p) => new THREE.Vector3(p.x, p.y, p.z));

        this.curve = new THREE.CatmullRomCurve3(pts, true, "catmullrom", 0.4);
        this.flightLength = this.curve.getLength();
        this.speed = config.santaSleigh?.speed ?? 38;
        this._progress = 0;

        this.rig = new THREE.Group();
        this.rig.scale.setScalar(2.05);
        this.group.add(this.rig);

        // Luz cálida del trineo para que Santa y sus renos resalten también al anochecer
        const sleighGlow = new THREE.PointLight(0xffdca8, 28, 45, 1.4);
        sleighGlow.position.set(0, 3.5, 2);
        this.rig.add(sleighGlow);

        this._reindeerList = [];
        this._trailPoints = null;
        this._trailData = [];
        this._trailEmitTimer = 0;
        this._trailCursor = 0;

        this._gifts = [];
        this._giftTimer = 1.6;
        this._giftCursor = 0;

        this._tmpPos = new THREE.Vector3();
        this._tmpAhead = new THREE.Vector3();
        this._tailWorld = new THREE.Vector3();
    }

    build() {
        this._buildSleighAndSanta();
        this._buildReindeerTeam();
        this._buildMagicTrail();
        this._buildGiftDropPool();
        // Colocar inicialmente al trineo sobre el centro de la ciudad para verlo al instante
        this._progress = 0.0;
        this.curve.getPointAt(0, this._tmpPos);
        this.curve.getPointAt(0.01, this._tmpAhead);
        this.rig.position.copy(this._tmpPos);
        this.rig.lookAt(this._tmpAhead);

        return this.group;
    }

    _buildSleighAndSanta() {
        const sleigh = new THREE.Group();
        sleigh.position.set(0, 0, -5.2);

        const redMat = this.materials.get("christmasRed");
        const goldMat = this.materials.get("gold");
        const darkMat = this.materials.get("darkSteel");
        const snowMat = this.materials.get("snowCap");

        // Patines curvos dorados con rizo frontal
        for (const sx of [-1.25, 1.25]) {
            const runnerCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(sx, 0.05, -2.5),
                new THREE.Vector3(sx, 0.0, 1.6),
                new THREE.Vector3(sx, 0.45, 2.5),
                new THREE.Vector3(sx, 1.25, 2.8),
                new THREE.Vector3(sx, 1.45, 2.2)
            ]);
            const runner = new THREE.Mesh(new THREE.TubeGeometry(runnerCurve, 22, 0.09, 7, false), goldMat);
            sleigh.add(runner);

            for (const sz of [-1.5, 0.8]) {
                const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.75, 6), goldMat);
                strut.position.set(sx, 0.42, sz);
                sleigh.add(strut);
            }
        }

        // Cuerpo rojo del trineo + borde dorado
        const baseFloor = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.3, 4.0), redMat);
        baseFloor.position.set(0, 0.85, -0.2);
        sleigh.add(baseFloor);

        const backRest = new THREE.Mesh(new THREE.BoxGeometry(2.45, 1.65, 0.35), redMat);
        backRest.position.set(0, 1.65, -2.1);
        backRest.rotation.x = -0.22;
        sleigh.add(backRest);

        const backTrim = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.2, 0.42), goldMat);
        backTrim.position.set(0, 2.48, -2.28);
        sleigh.add(backTrim);

        // Costados con perfil curvado y moldura dorada
        for (const sx of [-1.18, 1.18]) {
            const side = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.05, 4.0), redMat);
            side.position.set(sx, 1.38, -0.2);
            sleigh.add(side);

            const trim = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 4.05), goldMat);
            trim.position.set(sx, 1.9, -0.2);
            sleigh.add(trim);
        }

        const frontDashboard = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.15, 0.35), redMat);
        frontDashboard.position.set(0, 1.4, 1.75);
        frontDashboard.rotation.x = 0.25;
        sleigh.add(frontDashboard);

        // Faroles delanteros brillantes
        for (const sx of [-1.18, 1.18]) {
            const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.36, 8), this.materials.get("lampGlow"));
            lantern.position.set(sx, 2.15, 1.75);
            sleigh.add(lantern);
        }

        // Saco navideño lleno de regalos y panetones reales atrás del asiento
        const sack = new THREE.Mesh(
            new THREE.DodecahedronGeometry(1.05, 1),
            new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.85 })
        );
        sack.position.set(0, 1.55, -1.25);
        sack.scale.set(1.05, 0.9, 0.85);
        sleigh.add(sack);

        for (let i = 0; i < 4; i++) {
            const gift = new THREE.Mesh(
                new THREE.BoxGeometry(0.55, 0.55, 0.55),
                i < 3 ? this.materials.getPanettoneBox(i) : goldMat
            );
            gift.position.set((i - 1.5) * 0.42, 2.05 + (i % 2) * 0.22, -1.35 + (i % 2) * 0.25);
            gift.rotation.set(0.2 * i, 0.4 * i, 0.15);
            sleigh.add(gift);
        }

        // --- SANTA CLAUS ABORDO ---
        const santa = new THREE.Group();
        santa.position.set(0, 1.0, 0.15);

        const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.65, 1.15, 12), redMat);
        torso.position.y = 0.65;
        santa.add(torso);

        const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.62, 0.2, 12), darkMat);
        belt.position.y = 0.5;
        santa.add(belt);

        const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.12), goldMat);
        buckle.position.set(0, 0.5, 0.6);
        santa.add(buckle);

        const trimCollar = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.1, 8, 14), snowMat);
        trimCollar.rotation.x = Math.PI / 2;
        trimCollar.position.y = 1.22;
        santa.add(trimCollar);

        const faceMat = new THREE.MeshStandardMaterial({ color: 0xfecdd3, roughness: 0.6 });
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), faceMat);
        head.position.y = 1.56;
        santa.add(head);

        // Barba frondosa blanca
        const beard = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.65, 10), snowMat);
        beard.rotation.x = Math.PI;
        beard.position.set(0, 1.28, 0.22);
        santa.add(beard);

        // Gorro de Santa
        const hatRim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.09, 8, 14), snowMat);
        hatRim.rotation.x = Math.PI / 2;
        hatRim.position.y = 1.78;
        santa.add(hatRim);

        const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.72, 10), redMat);
        hatCone.position.set(0, 2.1, -0.08);
        hatCone.rotation.x = -0.3;
        santa.add(hatCone);

        const pom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), snowMat);
        pom.position.set(0, 2.42, -0.22);
        santa.add(pom);

        // Brazos hacia adelante sujetando riendas
        for (const sx of [-0.58, 0.58]) {
            const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.78, 8), redMat);
            arm.rotation.x = Math.PI / 2.6;
            arm.position.set(sx, 1.0, 0.38);
            santa.add(arm);
        }

        sleigh.add(santa);
        this.rig.add(sleigh);
    }

    /**
     * Yunta de 6 renos en 3 filas (con astas, collares dorados, arneses y patas galopando).
     */
    _buildReindeerTeam() {
        const furMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.78 });
        const chestMat = new THREE.MeshStandardMaterial({ color: 0xe7d8c5, roughness: 0.8 });
        const hornMat = new THREE.MeshStandardMaterial({ color: 0xd6bfa3, roughness: 0.7 });
        const harnessMat = this.materials.get("christmasRed");
        const goldMat = this.materials.get("gold");

        const rowZ = [-0.4, 3.3, 7.0]; // 3 pares hacia adelante (+Z)
        for (let r = 0; r < rowZ.length; r++) {
            const z = rowZ[r];
            // Barra transversal de tiro entre cada pareja
            const yoke = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6), this.materials.get("trunk"));
            yoke.rotation.z = Math.PI / 2;
            yoke.position.set(0, 0.65, z - 0.9);
            this.rig.add(yoke);

            for (let sideIdx = 0; sideIdx < 2; sideIdx++) {
                const sx = sideIdx === 0 ? -1.05 : 1.05;
                const isRudolph = (r === rowZ.length - 1 && sideIdx === 0);
                const deer = this._createSingleReindeer(furMat, chestMat, hornMat, harnessMat, goldMat, isRudolph);
                deer.group.position.set(sx, 0.85, z);
                this.rig.add(deer.group);
                this._reindeerList.push({
                    ...deer,
                    phase: r * 0.9 + sideIdx * 0.45
                });
            }
        }

        // Riendas rojas continuas desde el trineo hasta la fila líder
        for (const sx of [-1.05, 1.05]) {
            const reinCurve = new THREE.LineCurve3(
                new THREE.Vector3(sx * 0.55, 2.1, -4.4),
                new THREE.Vector3(sx, 1.75, 7.6)
            );
            const rein = new THREE.Mesh(new THREE.TubeGeometry(reinCurve, 8, 0.035, 5, false), harnessMat);
            this.rig.add(rein);
        }
    }

    _createSingleReindeer(furMat, chestMat, hornMat, harnessMat, goldMat, isRudolph) {
        const g = new THREE.Group();

        // Torso y pecho claro
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 1.55, 10), furMat);
        body.rotation.x = Math.PI / 2;
        g.add(body);

        const chest = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), chestMat);
        chest.position.set(0, -0.04, 0.58);
        g.add(chest);

        // Cuello erguido + collar de cascabeles dorados
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 0.85, 8), furMat);
        neck.position.set(0, 0.45, 0.72);
        neck.rotation.x = 0.42;
        g.add(neck);

        const collar = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.06, 6, 12), goldMat);
        collar.position.set(0, 0.25, 0.68);
        collar.rotation.x = 0.45;
        g.add(collar);

        // Arnés rojo alrededor del lomo
        const strap = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 6, 12), harnessMat);
        strap.position.set(0, 0.02, 0.1);
        g.add(strap);

        // Cabeza + hocico + orejas
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.62), furMat);
        head.position.set(0, 0.86, 1.08);
        g.add(head);

        if (isRudolph) {
            const nose = new THREE.Mesh(
                new THREE.SphereGeometry(0.09, 8, 8),
                new THREE.MeshStandardMaterial({
                    color: 0xff1e1e,
                    emissive: new THREE.Color(0xff0000),
                    emissiveIntensity: 2.5
                })
            );
            nose.position.set(0, 0.86, 1.42);
            g.add(nose);
        }

        // Cornamenta ramificada en V
        for (const ax of [-0.14, 0.14]) {
            const mainAntler = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.75, 6), hornMat);
            mainAntler.position.set(ax * 1.4, 1.32, 0.96);
            mainAntler.rotation.z = ax > 0 ? -0.45 : 0.45;
            mainAntler.rotation.x = -0.25;
            g.add(mainAntler);

            const tine = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 0.38, 5), hornMat);
            tine.position.set(ax * 2.1, 1.45, 1.05);
            tine.rotation.z = ax > 0 ? -0.1 : 0.1;
            tine.rotation.x = 0.35;
            g.add(tine);
        }

        // 4 patas articuladas (delanteras / traseras)
        const legGeo = new THREE.CylinderGeometry(0.08, 0.055, 0.78, 7);
        legGeo.translate(0, -0.38, 0);

        const frontLegs = [];
        const backLegs = [];
        for (const lx of [-0.22, 0.22]) {
            const fl = new THREE.Mesh(legGeo, furMat);
            fl.position.set(lx, -0.18, 0.52);
            g.add(fl);
            frontLegs.push(fl);

            const bl = new THREE.Mesh(legGeo, furMat);
            bl.position.set(lx, -0.18, -0.52);
            g.add(bl);
            backLegs.push(bl);
        }

        return { group: g, frontLegs, backLegs };
    }

    _buildMagicTrail() {
        const count = 260;
        const positions = new Float32Array(count * 3);
        const colors = new Float32Array(count * 3);

        const palette = [
            new THREE.Color(0xfef08a),
            new THREE.Color(0x7dd3fc),
            new THREE.Color(0xfbbf24),
            new THREE.Color(0xffffff)
        ];

        for (let i = 0; i < count; i++) {
            positions[i * 3 + 1] = -999;
            const c = palette[i % palette.length];
            colors[i * 3] = c.r;
            colors[i * 3 + 1] = c.g;
            colors[i * 3 + 2] = c.b;
            this._trailData.push({ life: 1, vel: new THREE.Vector3() });
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
        geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

        const mat = new THREE.PointsMaterial({
            map: this.textures.createSoftParticleTexture(),
            size: 1.9,
            vertexColors: true,
            transparent: true,
            opacity: 0.72,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        this._trailPoints = new THREE.Points(geo, mat);
        this.group.add(this._trailPoints);
    }

    _buildGiftDropPool() {
        const chuteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 });
        const boxGeo = new THREE.BoxGeometry(1.15, 1.15, 1.15);

        for (let i = 0; i < 8; i++) {
            const g = new THREE.Group();
            const box = new THREE.Mesh(boxGeo, this.materials.getPanettoneBox(i));
            g.add(box);

            // Pequeño paracaídas navideño arriba de la caja
            const canopy = new THREE.Mesh(
                new THREE.SphereGeometry(1.15, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.45),
                i % 2 === 0 ? this.materials.get("christmasRed") : chuteMat
            );
            canopy.position.y = 1.6;
            g.add(canopy);

            const string = new THREE.Mesh(
                new THREE.CylinderGeometry(0.03, 0.03, 1.2, 5),
                this.materials.get("gold")
            );
            string.position.y = 1.0;
            g.add(string);

            g.visible = false;
            this.group.add(g);
            this._gifts.push({
                mesh: g,
                active: false,
                velY: -8.5,
                landedTimer: 0,
                groundY: 42
            });
        }
    }

    _spawnGift(worldPos) {
        const item = this._gifts[this._giftCursor];
        this._giftCursor = (this._giftCursor + 1) % this._gifts.length;

        item.active = true;
        item.landedTimer = 0;
        item.velY = -7.5;
        item.groundY = Math.max(this.terrain.getHeightAt(worldPos.x, worldPos.z), -26);
        item.mesh.position.set(worldPos.x, worldPos.y - 1.5, worldPos.z);
        item.mesh.visible = true;
    }

    getSleighWorldPosition() {
        return this.rig.position;
    }

    update(dt, elapsedTime) {
        // 1. Avanzar el trineo suavemente por la curva entre montañas
        this._progress = (this._progress + (this.speed * dt) / Math.max(1, this.flightLength)) % 1;
        this.curve.getPointAt(this._progress, this._tmpPos);
        this.curve.getPointAt((this._progress + 0.008) % 1, this._tmpAhead);

        this.rig.position.copy(this._tmpPos);
        this.rig.lookAt(this._tmpAhead);

        // Galope sincronizado de los 6 renos en el aire
        for (const deer of this._reindeerList) {
            const g = Math.sin(elapsedTime * 8.5 + deer.phase);
            for (const fl of deer.frontLegs) fl.rotation.x = g * 0.72 - 0.15;
            for (const bl of deer.backLegs) bl.rotation.x = -g * 0.72 + 0.15;
            deer.group.position.y = 0.85 + Math.sin(elapsedTime * 8.5 + deer.phase) * 0.12;
        }

        // 2. Rastro mágico de partículas doradas/estrellas detrás del trineo
        this.rig.updateMatrixWorld(true);
        this._tailWorld.set(0, 0.5, -7.2).applyMatrix4(this.rig.matrixWorld);

        const attr = this._trailPoints.geometry.attributes.position;
        this._trailEmitTimer += dt;
        while (this._trailEmitTimer >= 0.015) {
            this._trailEmitTimer -= 0.015;
            const idx = this._trailCursor;
            this._trailCursor = (this._trailCursor + 1) % this._trailData.length;
            const td = this._trailData[idx];
            td.life = 0;
            td.vel.set(
                (Math.random() - 0.5) * 4.5,
                (Math.random() - 0.5) * 3.0 + 1.2,
                (Math.random() - 0.5) * 4.5
            );
            attr.setXYZ(
                idx,
                this._tailWorld.x + (Math.random() - 0.5) * 2.4,
                this._tailWorld.y + (Math.random() - 0.5) * 1.4,
                this._tailWorld.z + (Math.random() - 0.5) * 2.4
            );
        }

        for (let i = 0; i < this._trailData.length; i++) {
            const td = this._trailData[i];
            if (td.life < 1) {
                td.life += dt * 0.45;
                if (td.life >= 1) {
                    attr.setY(i, -999);
                } else {
                    attr.setXYZ(
                        i,
                        attr.getX(i) + td.vel.x * dt,
                        attr.getY(i) + td.vel.y * dt,
                        attr.getZ(i) + td.vel.z * dt
                    );
                }
            }
        }
        attr.needsUpdate = true;

        // 3. Soltar regalos hacia las montañas y mesetas
        this._giftTimer -= dt;
        if (this._giftTimer <= 0) {
            this._giftTimer = 2.6;
            if (Math.hypot(this._tmpPos.x, this._tmpPos.z) < 420) {
                this._spawnGift(this._tailWorld);
            }
        }

        for (const gift of this._gifts) {
            if (!gift.active) continue;
            if (gift.landedTimer > 0) {
                gift.landedTimer -= dt;
                if (gift.landedTimer <= 0) {
                    gift.active = false;
                    gift.mesh.visible = false;
                }
                continue;
            }
            gift.mesh.position.y += gift.velY * dt;
            gift.mesh.rotation.y += dt * 1.4;
            if (gift.mesh.position.y <= gift.groundY + 0.65) {
                gift.mesh.position.y = gift.groundY + 0.65;
                gift.landedTimer = 4.5;
            }
        }
    }
}
