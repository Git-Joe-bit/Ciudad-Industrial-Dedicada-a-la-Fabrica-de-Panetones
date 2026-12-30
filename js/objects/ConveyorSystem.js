import * as THREE from "three";

/**
 * Sistema animado de cinta transportadora exterior sacando cajas de panetones
 * desde el portón este de la Mega-Fábrica hacia el puente carretero de distribución.
 */
export class ConveyorSystem {
    constructor(config, materialManager) {
        this.config = config;
        this.materials = materialManager;

        this.group = new THREE.Group();
        this.group.name = "ConveyorSystem";

        this.boxes = [];
        this.beltMaterial = this.materials.get("conveyorBelt");
        this.speedMultiplier = 1.0;

        const s = config.conveyor.start;
        const e = config.conveyor.end;
        this.startVec = new THREE.Vector3(s.x, s.y, s.z);
        this.endVec = new THREE.Vector3(e.x, e.y, e.z);
        this.length = this.startVec.distanceTo(this.endVec);
        this.direction = this.endVec.clone().sub(this.startVec).normalize();
    }

    build() {
        const mid = this.startVec.clone().add(this.endVec).multiplyScalar(0.5);
        const angleY = Math.atan2(this.direction.z, this.direction.x);
        const slope = Math.asin((this.endVec.y - this.startVec.y) / this.length);
        const w = this.config.conveyor.width;

        const frameGroup = new THREE.Group();
        frameGroup.position.copy(mid);
        frameGroup.rotation.y = -angleY;
        frameGroup.rotation.z = slope;

        const railGeo = new THREE.BoxGeometry(this.length, 0.55, 0.25);
        for (const zSide of [-w / 2 - 0.12, w / 2 + 0.12]) {
            const rail = new THREE.Mesh(railGeo, this.materials.get("darkSteel"));
            rail.position.set(0, 0.1, zSide);
            rail.castShadow = true;
            frameGroup.add(rail);
        }

        const belt = new THREE.Mesh(
            new THREE.BoxGeometry(this.length, 0.22, w),
            this.beltMaterial
        );
        belt.receiveShadow = true;
        frameGroup.add(belt);

        this.group.add(frameGroup);

        const summitY = this.config.terrain.summitY;
        const legs = 4;
        for (let i = 0; i < legs; i++) {
            const t = i / (legs - 1);
            const p = this.startVec.clone().lerp(this.endVec, t);
            const legH = p.y - summitY;
            const postGeo = new THREE.BoxGeometry(0.32, legH, 0.32);

            for (const dz of [-w / 2, w / 2]) {
                const post = new THREE.Mesh(postGeo, this.materials.get("steel"));
                post.position.set(p.x, summitY + legH / 2, p.z + dz);
                post.castShadow = true;
                this.group.add(post);
            }
        }

        // Plataforma receptora al final de la cinta
        const table = new THREE.Mesh(
            new THREE.BoxGeometry(3.4, 1.4, 3.6),
            this.materials.get("steel")
        );
        table.position.set(this.endVec.x + 1.5, summitY + 0.7, this.endVec.z);
        table.castShadow = true;
        table.receiveShadow = true;
        this.group.add(table);

        const boxGeo = new THREE.BoxGeometry(1.1, 1.1, 1.1);
        const count = this.config.conveyor.boxCount;
        for (let i = 0; i < count; i++) {
            const mesh = new THREE.Mesh(boxGeo, this.materials.getPanettoneBox(i));
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            this.group.add(mesh);

            this.boxes.push({
                mesh,
                progress: i / count,
                yawOffset: (i % 3 - 1) * 0.1
            });
        }

        return this.group;
    }

    setSpeedMultiplier(mult) {
        this.speedMultiplier = Math.max(0.2, mult);
    }

    update(dt) {
        const s = this.speedMultiplier;
        const speedNorm = (this.config.conveyor.speed * s) / this.length;
        const tex = this.beltMaterial.map;
        if (tex) {
            tex.offset.x = (tex.offset.x - dt * 1.4 * s) % 1;
        }

        for (const item of this.boxes) {
            item.progress = (item.progress + dt * speedNorm) % 1;
            const pos = this.startVec.clone().lerp(this.endVec, item.progress);
            item.mesh.position.set(pos.x, pos.y + 0.68, pos.z);
            item.mesh.rotation.y = item.yawOffset;
        }
    }
}
