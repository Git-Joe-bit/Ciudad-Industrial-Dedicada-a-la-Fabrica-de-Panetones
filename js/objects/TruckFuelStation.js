import * as THREE from "three";

/**
 * Estación de Carga Eléctrica / Combustible y Peaje Logístico para Camiones (POO).
 * La barrera se levanta automáticamente cuando se acerca un camión o al interactuar con [E].
 */
export class TruckFuelStation {
    constructor(config, materialManager, collisionWorld, lightPool = null) {
        this.config = config;
        this.materials = materialManager;
        this.collisionWorld = collisionWorld;
        this.lightPool = lightPool;

        this.group = new THREE.Group();
        this.group.name = "TruckFuelStation";

        const fs = config.fuelStation;
        this.origin = new THREE.Vector3(fs.position.x, fs.position.y, fs.position.z);
        this.group.position.copy(this.origin);
        this.group.rotation.y = fs.rotY;

        this._barrierArm = null;
        this._manualOpenTimer = 0;
    }

    build() {
        // Plataforma base
        const pad = new THREE.Mesh(
            new THREE.BoxGeometry(14, 0.35, 11),
            this.materials.get("concrete")
        );
        pad.position.y = 0.18;
        pad.receiveShadow = true;
        this.group.add(pad);

        // 4 Pilares del techo de la estación
        const colGeo = new THREE.CylinderGeometry(0.26, 0.3, 5.2, 8);
        for (const cx of [-4.5, 4.5]) {
            for (const cz of [-3.6, 3.6]) {
                const col = new THREE.Mesh(colGeo, this.materials.get("christmasRed"));
                col.position.set(cx, 2.8, cz);
                col.castShadow = true;
                this.group.add(col);
            }
        }

        // Marquesina iluminada + letrero
        const canopy = new THREE.Mesh(
            new THREE.BoxGeometry(12.2, 0.85, 9.6),
            this.materials.get("darkSteel")
        );
        canopy.position.y = 5.6;
        canopy.castShadow = true;
        this.group.add(canopy);

        const trim = new THREE.Mesh(
            new THREE.BoxGeometry(12.5, 0.35, 9.9),
            this.materials.get("gold")
        );
        trim.position.y = 5.25;
        this.group.add(trim);

        const snow = new THREE.Mesh(
            new THREE.BoxGeometry(12.3, 0.35, 9.7),
            this.materials.get("snowCap")
        );
        snow.position.y = 6.2;
        this.group.add(snow);

        const canopyLamp = new THREE.Mesh(
            new THREE.BoxGeometry(5.0, 0.16, 2.0),
            this.materials.get("lampGlow")
        );
        canopyLamp.position.set(0, 5.1, 0);
        this.group.add(canopyLamp);

        this.lightPool?.registerEmitter({
            position: this.origin.clone().add(new THREE.Vector3(0, 4.8, 0)),
            color: 0xfff1c9,
            intensity: 16,
            distance: 24
        });

        // 2 Surtidores / Cargadores rápidos para camiones
        for (const px of [-2.4, 2.4]) {
            const pump = new THREE.Mesh(
                new THREE.BoxGeometry(1.1, 2.3, 0.85),
                this.materials.get("stainless")
            );
            pump.position.set(px, 1.35, -3.4);
            pump.castShadow = true;
            this.group.add(pump);

            const screen = new THREE.Mesh(
                new THREE.PlaneGeometry(0.7, 0.55),
                this.materials.get("lampGlow")
            );
            screen.position.set(px, 1.75, -2.95);
            this.group.add(screen);
        }

        // Caseta de peaje + barrera automática
        const booth = new THREE.Mesh(
            new THREE.BoxGeometry(2.6, 3.0, 2.4),
            this.materials.get("steel")
        );
        booth.position.set(-5.8, 1.7, 3.4);
        booth.castShadow = true;
        this.group.add(booth);

        const boothWin = new THREE.Mesh(
            new THREE.BoxGeometry(2.68, 1.1, 1.6),
            this.materials.get("windowLit")
        );
        boothWin.position.set(-5.8, 2.2, 3.4);
        this.group.add(boothWin);

        // Brazo de barrera pivotante
        const post = new THREE.Mesh(
            new THREE.BoxGeometry(0.45, 1.3, 0.45),
            this.materials.get("gold")
        );
        post.position.set(-4.0, 0.85, 3.6);
        this.group.add(post);

        this._barrierArm = new THREE.Group();
        this._barrierArm.position.set(-4.0, 1.35, 3.6);
        const bar = new THREE.Mesh(
            new THREE.BoxGeometry(7.2, 0.16, 0.16),
            this.materials.get("candyCane")
        );
        bar.position.x = 3.6;
        this._barrierArm.add(bar);
        this.group.add(this._barrierArm);

        if (this.collisionWorld) {
            this.collisionWorld.addBoxColliderCenter(this.origin.x, this.origin.y + 1.5, this.origin.z, 3.0, 3.0, 2.5);
            this.collisionWorld.addInteractable(
                this.origin.clone().add(new THREE.Vector3(0, 1.5, 0)),
                6.0,
                "Estación de Carga y Peaje: Abrir barrera manualmente",
                () => {
                    this._manualOpenTimer = 4.5;
                    return "⛽ Barrera logística abierta · Cargadores listos para la flota.";
                }
            );
        }

        return this.group;
    }

    update(dt, trucks = []) {
        if (this._manualOpenTimer > 0) this._manualOpenTimer -= dt;

        let truckNear = this._manualOpenTimer > 0;
        for (const t of trucks) {
            if (t.root.visible && t.root.position.distanceTo(this.origin) < 22) {
                truckNear = true;
                break;
            }
        }

        if (this._barrierArm) {
            const targetAngle = truckNear ? 1.25 : 0;
            this._barrierArm.rotation.z = THREE.MathUtils.lerp(this._barrierArm.rotation.z, targetAngle, Math.min(1, dt * 5));
        }
    }
}
