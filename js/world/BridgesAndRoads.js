import * as THREE from "three";

/**
 * Red completa de puentes caminables y carreteras viaducto entre las 8 mesetas (POO).
 * Registra superficies caminables sin desniveles en CollisionWorld para el Modo Turista.
 */
export class BridgesAndRoads {
    constructor(config, materialManager, terrainBuilder, collisionWorld) {
        this.config = config;
        this.materials = materialManager;
        this.terrain = terrainBuilder;
        this.collisionWorld = collisionWorld;

        this.group = new THREE.Group();
        this.group.name = "BridgesAndRoads";
    }

    build() {
        const b = this.config.bridges;
        for (const [key, spec] of Object.entries(b)) {
            if (Array.isArray(spec)) {
                this._buildMountainViaduct(spec, 8.8, key);
                continue;
            }
            if (!spec || !spec.from || !spec.to) continue;
            if (spec.style === "suspension") {
                this._buildSuspensionBridge(spec);
            } else if (spec.style === "highway") {
                this._buildHighwayBridge(spec);
            } else if (spec.style === "wood") {
                this._buildWoodBridge(spec);
            } else {
                this._buildIndustrialBridge(spec, spec.style === "pipes");
            }
        }

        this._buildTruckRouteRoads();

        return this.group;
    }

    /**
     * Construye carreteras de asfalto continuas con pilares bajo TODAS las rutas de camiones
     * para garantizar que ningún transporte ruede en el aire ni fuera de vía.
     */
    _buildTruckRouteRoads() {
        const allRoutes = [
            ...(this.config.trucks?.outgoingRoutes || []),
            ...(this.config.trucks?.incomingRoutes || [])
        ];
        if (allRoutes.length === 0) return;

        const roadSegments = [];
        const up = new THREE.Vector3(0, 1, 0);

        for (const pts of allRoutes) {
            if (!pts || pts.length < 2) continue;
            const vecs = pts.map((p) => new THREE.Vector3(p.x, p.y, p.z));
            const curve = new THREE.CatmullRomCurve3(vecs, false, "catmullrom", 0.25);
            const steps = Math.max(18, Math.ceil(curve.getLength() / 6.0));

            for (let i = 0; i < steps; i++) {
                const t0 = i / steps;
                const t1 = (i + 1) / steps;
                const p0 = curve.getPointAt(t0);
                const p1 = curve.getPointAt(t1);
                if (p0.y < -15 || p1.y < -15) continue;
                roadSegments.push({ p0, p1 });
            }
        }

        if (roadSegments.length === 0) return;

        const deckGeo = new THREE.BoxGeometry(1, 0.36, 7.6);
        const asphaltGeo = new THREE.BoxGeometry(1, 0.14, 6.2);
        const stripeGeo = new THREE.BoxGeometry(0.55, 0.16, 0.22);

        const deckInst = new THREE.InstancedMesh(deckGeo, this.materials.get("concrete"), roadSegments.length);
        const asphaltInst = new THREE.InstancedMesh(asphaltGeo, this.materials.get("asphalt"), roadSegments.length);
        const stripeInst = new THREE.InstancedMesh(stripeGeo, this.materials.get("gold"), roadSegments.length);
        deckInst.receiveShadow = true;
        asphaltInst.receiveShadow = true;

        const dummy = new THREE.Object3D();
        const pierQueue = [];

        for (let i = 0; i < roadSegments.length; i++) {
            const { p0, p1 } = roadSegments[i];
            const dir = p1.clone().sub(p0);
            const len = dir.length();
            const mid = p0.clone().add(p1).multiplyScalar(0.5);
            const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir.clone().normalize());

            dummy.position.set(mid.x, mid.y - 0.16, mid.z);
            dummy.quaternion.copy(q);
            dummy.scale.set(len + 1.2, 1, 1);
            dummy.updateMatrix();
            deckInst.setMatrixAt(i, dummy.matrix);

            dummy.position.set(mid.x, mid.y + 0.05, mid.z);
            dummy.updateMatrix();
            asphaltInst.setMatrixAt(i, dummy.matrix);

            dummy.position.set(mid.x, mid.y + 0.07, mid.z);
            dummy.scale.set(len * 0.45, 1, 1);
            dummy.updateMatrix();
            stripeInst.setMatrixAt(i, dummy.matrix);

            if (i % 4 === 0) {
                const gy = this.terrain.getHeightAt(mid.x, mid.z);
                if (mid.y - gy > 1.8) {
                    pierQueue.push({ x: mid.x, topY: mid.y - 0.25, z: mid.z, h: mid.y - gy + 2.5 });
                }
            }
        }

        deckInst.instanceMatrix.needsUpdate = true;
        asphaltInst.instanceMatrix.needsUpdate = true;
        stripeInst.instanceMatrix.needsUpdate = true;
        this.group.add(deckInst, asphaltInst, stripeInst);

        if (pierQueue.length > 0) {
            const pierInst = new THREE.InstancedMesh(
                new THREE.BoxGeometry(2.0, 1, 2.0),
                this.materials.get("concrete"),
                pierQueue.length
            );
            const pDummy = new THREE.Object3D();
            for (let i = 0; i < pierQueue.length; i++) {
                const pr = pierQueue[i];
                pDummy.position.set(pr.x, pr.topY - pr.h / 2, pr.z);
                pDummy.rotation.set(0, 0, 0);
                pDummy.scale.set(1, pr.h, 1);
                pDummy.updateMatrix();
                pierInst.setMatrixAt(i, pDummy.matrix);
            }
            pierInst.instanceMatrix.needsUpdate = true;
            this.group.add(pierInst);
        }

        void up;
    }

    _orientSegment(p1, p2) {
        const v1 = new THREE.Vector3(p1.x, p1.y, p1.z);
        const v2 = new THREE.Vector3(p2.x, p2.y, p2.z);
        const dir = v2.clone().sub(v1);
        const len = dir.length();
        const mid = v1.clone().add(v2).multiplyScalar(0.5);

        const q = new THREE.Quaternion().setFromUnitVectors(
            new THREE.Vector3(1, 0, 0),
            dir.clone().normalize()
        );

        return { v1, v2, dir, len, mid, q };
    }

    _registerWalkableBridge(p1, p2, width) {
        if (!this.collisionWorld) return;
        // Extender ligeramente los extremos hacia las mesetas para evitar escalones
        const v1 = new THREE.Vector3(p1.x, p1.y, p1.z);
        const v2 = new THREE.Vector3(p2.x, p2.y, p2.z);
        const ext = v2.clone().sub(v1).normalize().multiplyScalar(3.0);
        this.collisionWorld.addRamp(
            { x: v1.x - ext.x, y: v1.y, z: v1.z - ext.z },
            { x: v2.x + ext.x, y: v2.y, z: v2.z + ext.z },
            width
        );
    }

    _addPier(x, topY, z, width = 1.8) {
        const groundY = this.terrain.getHeightAt(x, z);
        const h = Math.max(4, topY - groundY + 4);
        const pier = new THREE.Mesh(
            new THREE.BoxGeometry(width, h, width),
            this.materials.get("concrete")
        );
        pier.position.set(x, topY - h / 2, z);
        pier.castShadow = true;
        pier.receiveShadow = true;
        this.group.add(pier);
    }

    _buildIndustrialBridge(spec, withPipes) {
        const { v1, v2, len, mid, q } = this._orientSegment(spec.from, spec.to);
        this._registerWalkableBridge(spec.from, spec.to, spec.width);

        const bridge = new THREE.Group();
        bridge.position.copy(mid);
        bridge.quaternion.copy(q);

        const deck = new THREE.Mesh(
            new THREE.BoxGeometry(len + 6, 0.7, spec.width),
            this.materials.get("steel")
        );
        deck.position.y = -0.25;
        deck.castShadow = true;
        deck.receiveShadow = true;
        bridge.add(deck);

        // Pasarela antideslizante central + faroles
        const railGeo = new THREE.BoxGeometry(len + 6, 1.25, 0.24);
        for (const sz of [-spec.width / 2 + 0.15, spec.width / 2 - 0.15]) {
            const rail = new THREE.Mesh(railGeo, this.materials.get("darkSteel"));
            rail.position.set(0, 0.65, sz);
            bridge.add(rail);
        }

        if (withPipes) {
            for (const [idx, pz] of [-spec.width / 2 - 0.9, -spec.width / 2 - 2.0].entries()) {
                const pipe = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.42, 0.42, len + 7, 12),
                    idx === 0 ? this.materials.get("stainless") : this.materials.get("gold")
                );
                pipe.rotation.z = Math.PI / 2;
                pipe.position.set(0, 1.35, pz);
                pipe.castShadow = true;
                bridge.add(pipe);
            }
        }

        this.group.add(bridge);
        for (const t of [0.3, 0.7]) {
            const p = v1.clone().lerp(v2, t);
            this._addPier(p.x, p.y - 0.3, p.z, 2.1);
        }
    }

    _buildHighwayBridge(spec) {
        const { v1, v2, len, mid, q } = this._orientSegment(spec.from, spec.to);
        this._registerWalkableBridge(spec.from, spec.to, spec.width);

        const bridge = new THREE.Group();
        bridge.position.copy(mid);
        bridge.quaternion.copy(q);

        const base = new THREE.Mesh(
            new THREE.BoxGeometry(len + 6, 0.85, spec.width),
            this.materials.get("concrete")
        );
        base.position.y = -0.35;
        base.castShadow = true;
        base.receiveShadow = true;
        bridge.add(base);

        const road = new THREE.Mesh(
            new THREE.BoxGeometry(len + 6, 0.16, spec.width - 1.2),
            this.materials.get("asphalt")
        );
        road.position.y = 0.12;
        road.receiveShadow = true;
        bridge.add(road);

        const guardGeo = new THREE.BoxGeometry(len + 6, 0.9, 0.35);
        for (const sz of [-spec.width / 2 + 0.25, spec.width / 2 - 0.25]) {
            const guard = new THREE.Mesh(guardGeo, this.materials.get("darkSteel"));
            guard.position.set(0, 0.55, sz);
            bridge.add(guard);
        }

        // Faroles sobre el puente
        for (const lx of [-len * 0.28, len * 0.28]) {
            const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.8, 6), this.materials.get("darkSteel"));
            pole.position.set(lx, 2.0, -spec.width / 2 + 0.3);
            bridge.add(pole);

            const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), this.materials.get("lampGlow"));
            bulb.position.set(lx, 4.0, -spec.width / 2 + 0.3);
            bridge.add(bulb);
        }

        this.group.add(bridge);
        for (const t of [0.3, 0.7]) {
            const p = v1.clone().lerp(v2, t);
            this._addPier(p.x, p.y - 0.5, p.z, 2.8);
        }
    }

    _buildWoodBridge(spec) {
        const { v1, v2, len, mid, q } = this._orientSegment(spec.from, spec.to);
        this._registerWalkableBridge(spec.from, spec.to, spec.width);

        const g = new THREE.Group();
        g.position.copy(mid);
        g.quaternion.copy(q);

        const deck = new THREE.Mesh(
            new THREE.BoxGeometry(len + 5.5, 0.45, spec.width),
            this.materials.get("cabinWood")
        );
        deck.position.y = -0.18;
        deck.castShadow = true;
        deck.receiveShadow = true;
        g.add(deck);

        const railGeo = new THREE.BoxGeometry(len + 5.5, 0.9, 0.18);
        for (const sz of [-spec.width / 2 + 0.15, spec.width / 2 - 0.15]) {
            const rail = new THREE.Mesh(railGeo, this.materials.get("cabinWood"));
            rail.position.set(0, 0.55, sz);
            g.add(rail);
        }

        this.group.add(g);
        const p = v1.clone().lerp(v2, 0.5);
        this._addPier(p.x, p.y - 0.3, p.z, 1.5);
    }

    _buildSuspensionBridge(spec) {
        const { len, mid, q } = this._orientSegment(spec.from, spec.to);
        this._registerWalkableBridge(spec.from, spec.to, spec.width);

        const bridge = new THREE.Group();
        bridge.position.copy(mid);
        bridge.quaternion.copy(q);

        const deck = new THREE.Mesh(
            new THREE.BoxGeometry(len + 6, 0.45, spec.width),
            this.materials.get("cabinWood")
        );
        deck.position.y = -0.18;
        deck.castShadow = true;
        deck.receiveShadow = true;
        bridge.add(deck);

        const railGeo = new THREE.BoxGeometry(len + 6, 0.95, 0.18);
        for (const sz of [-spec.width / 2 + 0.15, spec.width / 2 - 0.15]) {
            const rail = new THREE.Mesh(railGeo, this.materials.get("cabinWood"));
            rail.position.set(0, 0.55, sz);
            bridge.add(rail);
        }

        const towerGeo = new THREE.BoxGeometry(0.65, 6.2, 0.65);
        for (const sx of [-len / 2 + 0.4, len / 2 - 0.4]) {
            for (const sz of [-spec.width / 2 + 0.15, spec.width / 2 - 0.15]) {
                const tower = new THREE.Mesh(towerGeo, this.materials.get("christmasRed"));
                tower.position.set(sx, 3.0, sz);
                tower.castShadow = true;
                bridge.add(tower);
            }
            const crossBar = new THREE.Mesh(
                new THREE.BoxGeometry(0.5, 0.5, spec.width + 0.4),
                this.materials.get("gold")
            );
            crossBar.position.set(sx, 5.8, 0);
            bridge.add(crossBar);
        }

        for (const sz of [-spec.width / 2 + 0.15, spec.width / 2 - 0.15]) {
            const curve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(-len / 2 + 0.4, 5.8, sz),
                new THREE.Vector3(-len / 4, 2.8, sz),
                new THREE.Vector3(0, 1.8, sz),
                new THREE.Vector3(len / 4, 2.8, sz),
                new THREE.Vector3(len / 2 - 0.4, 5.8, sz)
            ]);
            const cable = new THREE.Mesh(
                new THREE.TubeGeometry(curve, 20, 0.08, 6, false),
                this.materials.get("darkSteel")
            );
            bridge.add(cable);

            for (let i = 1; i <= 5; i++) {
                const pt = curve.getPoint(i / 6);
                const h = Math.max(0.4, pt.y - 0.3);
                const hanger = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.03, 0.03, h, 5),
                    this.materials.get("steel")
                );
                hanger.position.set(pt.x, h / 2 + 0.3, sz);
                bridge.add(hanger);

                if (i % 2 === 1) {
                    const lantern = new THREE.Mesh(
                        new THREE.SphereGeometry(0.22, 8, 8),
                        this.materials.get("lampGlow")
                    );
                    lantern.position.set(pt.x, pt.y - 0.25, sz);
                    bridge.add(lantern);
                }
            }
        }

        this.group.add(bridge);
    }

    _buildMountainViaduct(points, width, name) {
        const group = new THREE.Group();
        group.name = name;

        for (let i = 0; i < points.length - 1; i++) {
            const p1 = points[i];
            const p2 = points[i + 1];
            const { v1, v2, len, mid, q } = this._orientSegment(p1, p2);
            this._registerWalkableBridge(p1, p2, width);

            const seg = new THREE.Group();
            seg.position.copy(mid);
            seg.quaternion.copy(q);

            const slab = new THREE.Mesh(
                new THREE.BoxGeometry(len + 1.4, 0.8, width),
                this.materials.get("concrete")
            );
            slab.position.y = -0.35;
            slab.receiveShadow = true;
            slab.castShadow = true;
            seg.add(slab);

            const asphalt = new THREE.Mesh(
                new THREE.BoxGeometry(len + 1.4, 0.14, width - 1.0),
                this.materials.get("asphalt")
            );
            asphalt.position.y = 0.12;
            asphalt.receiveShadow = true;
            seg.add(asphalt);

            const railGeo = new THREE.BoxGeometry(len + 1.4, 0.65, 0.3);
            for (const sz of [-width / 2 + 0.2, width / 2 - 0.2]) {
                const rail = new THREE.Mesh(railGeo, this.materials.get("darkSteel"));
                rail.position.set(0, 0.5, sz);
                seg.add(rail);
            }

            group.add(seg);
            const midNode = v1.clone().lerp(v2, 0.5);
            this._addPier(midNode.x, midNode.y - 0.6, midNode.z, 2.4);
        }

        this.group.add(group);
    }
}
