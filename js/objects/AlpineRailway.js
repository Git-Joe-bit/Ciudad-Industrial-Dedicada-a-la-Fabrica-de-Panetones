import * as THREE from "three";

/**
 * Tren Navideño de Montaña (POO):
 * Viaducto ferroviario cerrado rodeando los distritos de la Ciudad Panetonera,
 * con estación de embarque, locomotora humeante y 3 vagones iluminados.
 */
export class AlpineRailway {
    constructor(config, materialManager, terrainBuilder, collisionWorld) {
        this.config = config;
        this.materials = materialManager;
        this.terrain = terrainBuilder;
        this.collisionWorld = collisionWorld;

        this.group = new THREE.Group();
        this.group.name = "AlpineRailway";

        const pts = config.railway.controlPoints.map((p) => new THREE.Vector3(p.x, p.y, p.z));
        this.curve = new THREE.CatmullRomCurve3(pts, true, "catmullrom", 0.35);
        this.trackLength = this.curve.getLength();
        this.speed = config.railway.speed;

        this._cars = [];
        this._wheels = [];
        this._progress = 0;
        this._steamParticles = null;
        this._steamData = [];
        this._locoChimneyWorld = new THREE.Vector3();
    }

    build() {
        this._buildTrackAndViaduct();
        this._buildMountainTunnels();
        this._buildStation();
        this._buildTrainCars();
        this._buildSteamSystem();
        return this.group;
    }

    _buildMountainTunnels() {
        const fractions = this.config.railway.tunnelFractions || [0.25, 0.75];
        const darkMat = new THREE.MeshBasicMaterial({ color: 0x050811 });

        for (const t of fractions) {
            const pos = this.curve.getPointAt(t);
            const ahead = this.curve.getPointAt((t + 0.006) % 1);
            const tg = new THREE.Group();
            tg.position.copy(pos);
            tg.lookAt(ahead);

            const arch = new THREE.Mesh(
                new THREE.CylinderGeometry(4.4, 5.2, 18, 10, 1, false, 0, Math.PI),
                this.materials.get("rock")
            );
            arch.rotation.z = Math.PI / 2;
            arch.rotation.y = Math.PI / 2;
            arch.position.y = 1.6;
            arch.castShadow = true;
            tg.add(arch);

            const liner = new THREE.Mesh(new THREE.BoxGeometry(4.4, 4.8, 17.5), darkMat);
            liner.position.y = 2.4;
            tg.add(liner);

            for (const sz of [-8.8, 8.8]) {
                const portal = new THREE.Mesh(new THREE.BoxGeometry(5.6, 5.8, 0.9), this.materials.get("concrete"));
                portal.position.set(0, 2.9, sz);
                tg.add(portal);
                const trim = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.7, 1.1), this.materials.get("christmasRed"));
                trim.position.set(0, 5.6, sz);
                tg.add(trim);
            }

            this.group.add(tg);
        }
    }

    _buildTrackAndViaduct() {
        // Tablero continuo del viaducto ferroviario
        const samples = 180;
        const up = new THREE.Vector3(0, 1, 0);

        const railPointsLeft = [];
        const railPointsRight = [];
        for (let i = 0; i <= samples; i++) {
            const t = (i % samples) / samples;
            const p = this.curve.getPointAt(t);
            const tan = this.curve.getTangentAt(t).normalize();
            const right = new THREE.Vector3().crossVectors(tan, up).normalize();
            railPointsLeft.push(p.clone().addScaledVector(right, -0.78).add(new THREE.Vector3(0, 0.28, 0)));
            railPointsRight.push(p.clone().addScaledVector(right, 0.78).add(new THREE.Vector3(0, 0.28, 0)));
        }

        // Dos rieles de acero inoxidable
        for (const rPts of [railPointsLeft, railPointsRight]) {
            const rCurve = new THREE.CatmullRomCurve3(rPts, true);
            const railMesh = new THREE.Mesh(
                new THREE.TubeGeometry(rCurve, 120, 0.08, 5, true),
                this.materials.get("stainless")
            );
            this.group.add(railMesh);
        }

        // Viaducto continuo solapado (cero huecos bajo las ruedas del tren)
        const tieCount = Math.max(1180, Math.ceil(this.trackLength / 2.95));
        const tieGeo = new THREE.BoxGeometry(2.4, 0.16, 0.4);
        const ties = new THREE.InstancedMesh(tieGeo, this.materials.get("cabinWood"), tieCount);

        const deckGeo = new THREE.BoxGeometry(3.8, 0.52, 3.6);
        const decks = new THREE.InstancedMesh(deckGeo, this.materials.get("concrete"), tieCount);
        decks.receiveShadow = true;

        const dummy = new THREE.Object3D();
        const pierPoints = [];

        for (let i = 0; i < tieCount; i++) {
            const t = i / tieCount;
            const pos = this.curve.getPointAt(t);
            const ahead = this.curve.getPointAt((t + 0.004) % 1);

            dummy.position.copy(pos);
            dummy.lookAt(ahead);
            dummy.updateMatrix();
            decks.setMatrixAt(i, dummy.matrix);

            dummy.position.set(pos.x, pos.y + 0.24, pos.z);
            dummy.updateMatrix();
            ties.setMatrixAt(i, dummy.matrix);

            if (i % 10 === 0) {
                pierPoints.push(pos);
            }
        }
        decks.instanceMatrix.needsUpdate = true;
        ties.instanceMatrix.needsUpdate = true;
        this.group.add(decks, ties);

        // Pilares instanciados bajando al terreno en los tramos aéreos sobre cañones
        const pierSpecs = [];
        for (const p of pierPoints) {
            const groundY = this.terrain.getHeightAt(p.x, p.z);
            const h = p.y - groundY;
            if (h > 1.5) {
                pierSpecs.push({ x: p.x, y: p.y - (h + 2) / 2 - 0.1, z: p.z, h: h + 2 });
            }
        }
        if (pierSpecs.length > 0) {
            const piers = new THREE.InstancedMesh(
                new THREE.BoxGeometry(1.5, 1, 1.5),
                this.materials.get("concrete"),
                pierSpecs.length
            );
            const pDummy = new THREE.Object3D();
            for (let i = 0; i < pierSpecs.length; i++) {
                const ps = pierSpecs[i];
                pDummy.position.set(ps.x, ps.y, ps.z);
                pDummy.rotation.set(0, 0, 0);
                pDummy.scale.set(1, ps.h, 1);
                pDummy.updateMatrix();
                piers.setMatrixAt(i, pDummy.matrix);
            }
            piers.instanceMatrix.needsUpdate = true;
            this.group.add(piers);
        }
    }

    _buildStation() {
        const stPos = this.config.railway.stationPos;
        const st = new THREE.Group();
        st.position.set(stPos.x, stPos.y, stPos.z);
        st.rotation.y = -0.4;

        const platform = new THREE.Mesh(
            new THREE.BoxGeometry(10, 0.7, 5),
            this.materials.get("concrete")
        );
        platform.position.set(0, 0.35, -4.5);
        platform.receiveShadow = true;
        st.add(platform);

        const colGeo = new THREE.BoxGeometry(0.35, 3.8, 0.35);
        for (const cx of [-4.2, 4.2]) {
            for (const cz of [-6.4, -2.6]) {
                const col = new THREE.Mesh(colGeo, this.materials.get("christmasRed"));
                col.position.set(cx, 2.5, cz);
                st.add(col);
            }
        }

        const roof = new THREE.Mesh(
            new THREE.BoxGeometry(10.8, 0.45, 5.6),
            this.materials.get("christmasGreen")
        );
        roof.position.set(0, 4.6, -4.5);
        roof.castShadow = true;
        st.add(roof);

        const snow = new THREE.Mesh(
            new THREE.BoxGeometry(11.0, 0.35, 5.8),
            this.materials.get("snowCap")
        );
        snow.position.set(0, 4.95, -4.5);
        st.add(snow);

        this.group.add(st);

        this.collisionWorld?.addInteractable(
            new THREE.Vector3(stPos.x, stPos.y + 1.5, stPos.z - 4.5),
            5.5,
            "Estación Ferroviaria Alpina: Ver estado del Expreso",
            () => "🚂 Expreso Panetonero en circuito completo alrededor de las 9 mesetas."
        );
    }

    _buildTrainCars() {
        const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.25, 12);
        wheelGeo.rotateZ(Math.PI / 2);

        // 3 Trenes navideños circulando separados en el gran circuito
        for (const baseOffset of [0, 0.33, 0.66]) {
            const loco = new THREE.Group();
            const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.45, 6.2), this.materials.get("darkSteel"));
            chassis.position.y = 0.72;
            loco.add(chassis);

            const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 3.6, 14), this.materials.get("christmasRed"));
            boiler.rotation.x = Math.PI / 2;
            boiler.position.set(0, 1.85, 0.8);
            boiler.castShadow = true;
            loco.add(boiler);

            const cab = new THREE.Mesh(new THREE.BoxGeometry(2.15, 2.3, 2.1), this.materials.get("christmasGreen"));
            cab.position.set(0, 2.05, -1.8);
            cab.castShadow = true;
            loco.add(cab);

            const cabWin = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.95, 1.3), this.materials.get("windowLit"));
            cabWin.position.set(0, 2.45, -1.8);
            loco.add(cabWin);

            const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 1.1, 10), this.materials.get("gold"));
            chimney.position.set(0, 3.1, 2.0);
            loco.add(chimney);

            const headlight = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), this.materials.get("lampGlow"));
            headlight.position.set(0, 2.05, 2.75);
            loco.add(headlight);

            this._addCarWheels(loco, wheelGeo, [-2.0, 0, 2.0]);
            this.group.add(loco);
            this._cars.push({ mesh: loco, lagDistance: 0, baseOffset });

            for (let c = 1; c <= 3; c++) {
                const wagon = new THREE.Group();
                const base = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.4, 5.4), this.materials.get("darkSteel"));
                base.position.y = 0.7;
                wagon.add(base);

                if (c < 3) {
                    const body = new THREE.Mesh(
                        new THREE.BoxGeometry(2.05, 1.95, 5.0),
                        this.materials.get(c === 1 ? "christmasGreen" : "christmasRed")
                    );
                    body.position.y = 1.85;
                    body.castShadow = true;
                    wagon.add(body);

                    const win = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.85, 3.8), this.materials.get("windowLit"));
                    win.position.y = 2.05;
                    wagon.add(win);

                    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.28, 5.2), this.materials.get("gold"));
                    roof.position.y = 2.95;
                    wagon.add(roof);
                } else {
                    for (let bi = 0; bi < 3; bi++) {
                        const bz = (bi - 1) * 1.4;
                        const crate = new THREE.Mesh(
                            new THREE.BoxGeometry(1.35, 1.35, 1.35),
                            this.materials.getPanettoneBox(bi)
                        );
                        crate.position.set(0, 1.55, bz);
                        crate.castShadow = true;
                        wagon.add(crate);
                    }
                }

                this._addCarWheels(wagon, wheelGeo, [-1.7, 1.7]);
                this.group.add(wagon);
                this._cars.push({ mesh: wagon, lagDistance: c * 6.4, baseOffset });
            }
        }
    }

    _addCarWheels(car, wheelGeo, zOffsets) {
        for (const wz of zOffsets) {
            for (const wx of [-0.88, 0.88]) {
                const w = new THREE.Mesh(wheelGeo, this.materials.get("gold"));
                w.position.set(wx, 0.48, wz);
                car.add(w);
                this._wheels.push(w);
            }
        }
    }

    _buildSteamSystem() {
        const count = 36;
        const positions = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) {
            this._steamData.push({
                pos: new THREE.Vector3(46, 46, 34),
                velY: 3.5 + Math.random() * 2.5,
                life: i / count
            });
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
        const mat = new THREE.PointsMaterial({
            color: 0xf8fafc,
            size: 2.6,
            transparent: true,
            opacity: 0.45,
            depthWrite: false
        });
        this._steamParticles = new THREE.Points(geo, mat);
        this.group.add(this._steamParticles);
    }

    getTrainWorldPosition() {
        return this._cars[0]?.mesh.position ?? null;
    }

    update(dt) {
        this._progress = (this._progress + (this.speed * dt) / this.trackLength) % 1;

        for (const car of this._cars) {
            const lagNorm = car.lagDistance / this.trackLength;
            const t = (this._progress + (car.baseOffset ?? 0) - lagNorm + 2) % 1;
            const pos = this.curve.getPointAt(t);
            const ahead = this.curve.getPointAt((t + 0.005) % 1);
            car.mesh.position.copy(pos);
            car.mesh.lookAt(ahead);
        }

        const spin = (this.speed * dt) / 0.42;
        for (const w of this._wheels) {
            w.rotation.x += spin;
        }

        // Vapor saliendo de la chimenea de la locomotora
        if (this._cars[0] && this._steamParticles) {
            this._cars[0].mesh.updateMatrixWorld(true);
            this._locoChimneyWorld.set(0, 3.7, 2.0).applyMatrix4(this._cars[0].mesh.matrixWorld);
            const attr = this._steamParticles.geometry.attributes.position;
            for (let i = 0; i < this._steamData.length; i++) {
                const s = this._steamData[i];
                s.life += dt * 0.65;
                if (s.life >= 1) {
                    s.life = 0;
                    s.pos.copy(this._locoChimneyWorld);
                } else {
                    s.pos.y += s.velY * dt;
                }
                attr.setXYZ(i, s.pos.x, s.pos.y, s.pos.z);
            }
            attr.needsUpdate = true;
        }
    }
}
