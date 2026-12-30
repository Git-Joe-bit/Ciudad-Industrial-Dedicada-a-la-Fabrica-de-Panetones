import * as THREE from "three";

/**
 * Patio Logístico en Meseta C: Contenedores apilados, grúa pórtico animada
 * y helipuerto voladizo en el borde del acantilado con balizas perimetrales.
 */
export class ContainerYard {
    constructor(config, materialManager) {
        this.config = config;
        this.materials = materialManager;

        this.group = new THREE.Group();
        this.group.name = "ContainerYard";

        this._trolley = null;
        this._hookGroup = null;
        this._beaconMats = [];
    }

    build() {
        this._buildYardPad();
        this._buildContainers();
        this._buildGantryCrane();
        this._buildGroundFreightTerminal();
        return this.group;
    }

    _buildYardPad() {
        const c = this.config.logistics.yardCenter;
        const pad = new THREE.Mesh(
            new THREE.BoxGeometry(44, 0.5, 42),
            this.materials.get("concrete")
        );
        pad.position.set(c.x + 6, c.y + 0.15, c.z - 4);
        pad.receiveShadow = true;
        this.group.add(pad);
    }

    _createContainerMesh(colorKey, w = 2.6, h = 2.6, d = 6.2) {
        const cont = new THREE.Group();
        const mat = this.materials.get(`container_${colorKey}`);

        const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        body.castShadow = true;
        body.receiveShadow = true;
        cont.add(body);

        const snow = new THREE.Mesh(
            new THREE.BoxGeometry(w - 0.15, 0.18, d - 0.15),
            this.materials.get("snowCap")
        );
        snow.position.y = h / 2 + 0.08;
        snow.receiveShadow = true;
        cont.add(snow);

        const barGeo = new THREE.CylinderGeometry(0.05, 0.05, h - 0.3, 6);
        for (const x of [-0.45, 0.45]) {
            const bar = new THREE.Mesh(barGeo, this.materials.get("darkSteel"));
            bar.position.set(x, 0, d / 2 + 0.04);
            cont.add(bar);
        }

        return cont;
    }

    _buildContainers() {
        const c = this.config.logistics.yardCenter;
        const y0 = c.y + 0.4;

        const layout = [
            { x: c.x - 10, y: y0 + 1.3, z: c.z + 4, color: "red", rotY: 0 },
            { x: c.x - 6.8, y: y0 + 1.3, z: c.z + 4, color: "green", rotY: 0 },
            { x: c.x - 10, y: y0 + 1.3, z: c.z + 12, color: "gold", rotY: 0 },
            { x: c.x - 6.8, y: y0 + 1.3, z: c.z + 12, color: "blue", rotY: 0 },
            { x: c.x + 2, y: y0 + 1.3, z: c.z + 14, color: "green", rotY: Math.PI / 2 },
            { x: c.x + 9.5, y: y0 + 1.3, z: c.z + 14, color: "red", rotY: Math.PI / 2 },

            { x: c.x - 10, y: y0 + 4.05, z: c.z + 4, color: "gold", rotY: 0 },
            { x: c.x - 6.8, y: y0 + 4.05, z: c.z + 12, color: "red", rotY: 0 },
            { x: c.x + 2, y: y0 + 4.05, z: c.z + 14, color: "slate", rotY: Math.PI / 2 }
        ];

        for (const item of layout) {
            const mesh = this._createContainerMesh(item.color);
            mesh.position.set(item.x, item.y, item.z);
            mesh.rotation.y = item.rotY;
            this.group.add(mesh);
        }
    }

    _buildGantryCrane() {
        const c = this.config.logistics.yardCenter;
        const baseY = c.y + 0.4;
        const craneGroup = new THREE.Group();
        craneGroup.position.set(c.x - 8.4, baseY, c.z + 8);

        const yellowMat = new THREE.MeshStandardMaterial({
            color: this.config.palette.craneYellow,
            roughness: 0.4,
            metalness: 0.55
        });
        this.materials.register("craneYellow", yellowMat);

        const spanX = 9.5;
        const spanZ = 16;
        const height = 10.5;

        const legGeo = new THREE.BoxGeometry(0.65, height, 0.65);
        for (const sx of [-spanX / 2, spanX / 2]) {
            for (const sz of [-spanZ / 2, spanZ / 2]) {
                const leg = new THREE.Mesh(legGeo, yellowMat);
                leg.position.set(sx, height / 2, sz);
                leg.castShadow = true;
                craneGroup.add(leg);
            }
        }

        const sideBeamGeo = new THREE.BoxGeometry(0.7, 0.85, spanZ + 1.5);
        for (const sx of [-spanX / 2, spanX / 2]) {
            const beam = new THREE.Mesh(sideBeamGeo, yellowMat);
            beam.position.set(sx, height, 0);
            beam.castShadow = true;
            craneGroup.add(beam);
        }

        const trolley = new THREE.Group();
        trolley.position.set(0, height + 0.6, 0);

        const bridge = new THREE.Mesh(new THREE.BoxGeometry(spanX + 1.2, 0.75, 1.3), yellowMat);
        bridge.castShadow = true;
        trolley.add(bridge);

        const cab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.4, 1.5), this.materials.get("windowLit"));
        cab.position.set(-2.5, -1.0, 0.7);
        trolley.add(cab);

        const hookGroup = new THREE.Group();
        const cableGeo = new THREE.CylinderGeometry(0.06, 0.06, 3.2, 6);
        for (const cx of [-0.9, 0.9]) {
            const cable = new THREE.Mesh(cableGeo, this.materials.get("darkSteel"));
            cable.position.set(cx, -1.6, 0);
            hookGroup.add(cable);
        }

        const spreader = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.35, 6.2), this.materials.get("darkSteel"));
        spreader.position.set(0, -3.2, 0);
        hookGroup.add(spreader);

        const liftedContainer = this._createContainerMesh("green");
        liftedContainer.position.set(0, -4.7, 0);
        hookGroup.add(liftedContainer);

        trolley.add(hookGroup);
        craneGroup.add(trolley);

        this._trolley = trolley;
        this._hookGroup = hookGroup;
        this.group.add(craneGroup);
    }

    _buildGroundFreightTerminal() {
        const c = this.config.logistics.yardCenter;
        const term = new THREE.Group();
        term.position.set(c.x + 28, c.y + 0.15, c.z - 2);

        const apron = new THREE.Mesh(
            new THREE.BoxGeometry(18, 0.5, 20),
            this.materials.get("asphalt")
        );
        apron.receiveShadow = true;
        term.add(apron);

        const dock = new THREE.Mesh(
            new THREE.BoxGeometry(14, 0.9, 5.5),
            this.materials.get("concrete")
        );
        dock.position.set(0, 0.45, -6.5);
        dock.receiveShadow = true;
        term.add(dock);

        for (let i = -2; i <= 2; i++) {
            const box = new THREE.Mesh(
                new THREE.BoxGeometry(1.5, 1.5, 1.5),
                this.materials.getPanettoneBox(i + 2)
            );
            box.position.set(i * 2.3, 1.65, -6.5);
            box.castShadow = true;
            term.add(box);
        }

        const bulbGeo = new THREE.SphereGeometry(0.24, 8, 8);
        for (const [bx, bz] of [[-8.2, -9], [8.2, -9], [-8.2, 9], [8.2, 9]]) {
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 3.2, 8), this.materials.get("darkSteel"));
            post.position.set(bx, 1.6, bz);
            term.add(post);

            const mat = new THREE.MeshStandardMaterial({
                color: 0xfbbf24,
                emissive: new THREE.Color(0xf59e0b),
                emissiveIntensity: 1.5
            });
            this._beaconMats.push(mat);
            const bulb = new THREE.Mesh(bulbGeo, mat);
            bulb.position.set(bx, 3.3, bz);
            term.add(bulb);
        }

        this.group.add(term);
    }

    update(_dt, elapsedTime) {
        if (this._trolley && this._hookGroup) {
            this._trolley.position.z = Math.sin(elapsedTime * 0.42) * 5.0;
            this._hookGroup.position.y = Math.sin(elapsedTime * 0.85) * 0.45;
            this._hookGroup.rotation.z = Math.sin(elapsedTime * 0.9) * 0.025;
        }

        for (let i = 0; i < this._beaconMats.length; i++) {
            const wave = Math.sin(elapsedTime * 5.0 - i * 0.8);
            this._beaconMats[i].emissiveIntensity = wave > 0.2 ? 2.4 : 0.35;
        }
    }
}
