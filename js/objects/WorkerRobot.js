import * as THREE from "three";

/**
 * Clase base POO para robots trabajadores autónomos sobre rutas 3D (mesetas y puentes).
 */
class WorkerRobotBase {
    constructor(spec, materialManager) {
        this.id = spec.id;
        this.role = spec.role;
        this.speed = spec.speed;
        this.accentColor = spec.accentColor;
        this.materials = materialManager;

        this.waypoints = spec.waypoints.map((w) => new THREE.Vector3(w.x, w.y ?? 42, w.z));
        this.currentIndex = 0;
        this.walkCycle = Math.random() * Math.PI * 2;

        this.root = new THREE.Group();
        this.root.name = `WorkerRobot_${this.id}`;
        this.root.position.copy(this.waypoints[0]);

        this.bodyGroup = new THREE.Group();
        this.root.add(this.bodyGroup);

        this.accentMat = new THREE.MeshStandardMaterial({
            color: this.accentColor,
            roughness: 0.35,
            metalness: 0.45
        });
        this.visorMat = new THREE.MeshStandardMaterial({
            color: 0x67e8f9,
            emissive: new THREE.Color(0x06b6d4),
            emissiveIntensity: 1.8,
            roughness: 0.2
        });
        this.materials.register(`robotAccent_${this.id}`, this.accentMat);
        this.materials.register(`robotVisor_${this.id}`, this.visorMat, { nightMaxIntensity: 2.5, nightMinIntensity: 0.9 });
    }

    _buildSantaHat(scale = 1) {
        const hat = new THREE.Group();
        hat.scale.setScalar(scale);

        const trim = new THREE.Mesh(
            new THREE.TorusGeometry(0.36, 0.09, 8, 16),
            this.materials.get("snowCap")
        );
        trim.rotation.x = Math.PI / 2;
        hat.add(trim);

        const cone = new THREE.Mesh(
            new THREE.ConeGeometry(0.36, 0.72, 12),
            this.materials.get("christmasRed")
        );
        cone.position.set(0.05, 0.34, 0);
        cone.rotation.z = -0.18;
        cone.castShadow = true;
        hat.add(cone);

        const pom = new THREE.Mesh(
            new THREE.SphereGeometry(0.11, 8, 8),
            this.materials.get("snowCap")
        );
        pom.position.set(0.18, 0.68, 0);
        hat.add(pom);

        return hat;
    }

    update(dt, elapsedTime) {
        if (this.waypoints.length < 2) return;

        const nextIdx = (this.currentIndex + 1) % this.waypoints.length;
        const target = this.waypoints[nextIdx];
        const toTarget = target.clone().sub(this.root.position);

        const dist = toTarget.length();
        const step = this.speed * dt;

        if (dist <= step + 0.18) {
            this.currentIndex = nextIdx;
        } else {
            toTarget.normalize();
            this.root.position.addScaledVector(toTarget, step);

            const desiredYaw = Math.atan2(toTarget.x, toTarget.z);
            let diff = desiredYaw - this.root.rotation.y;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            this.root.rotation.y += diff * Math.min(1, dt * 6.5);
        }

        this.walkCycle += dt * this.speed * 2.2;
        this.animateLimbs(dt, elapsedTime);
    }

    animateLimbs(_dt, _elapsedTime) {}
}

/**
 * Robot Cargador sobre orugas industriales llevando cajas de Panetón Alpino.
 */
export class LoaderWorkerRobot extends WorkerRobotBase {
    constructor(spec, materialManager) {
        super(spec, materialManager);
        this._head = null;
        this._build();
    }

    _build() {
        const dark = this.materials.get("darkSteel");
        const steel = this.materials.get("steel");

        const trackGeo = new THREE.BoxGeometry(0.36, 0.42, 1.55);
        for (const sx of [-0.52, 0.52]) {
            const track = new THREE.Mesh(trackGeo, dark);
            track.position.set(sx, 0.22, 0);
            track.castShadow = true;
            this.bodyGroup.add(track);
        }

        const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.35, 1.2), steel);
        chassis.position.set(0, 0.52, 0);
        chassis.castShadow = true;
        this.bodyGroup.add(chassis);

        const torso = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.95, 0.95), this.accentMat);
        torso.position.set(0, 1.15, -0.05);
        torso.castShadow = true;
        this.bodyGroup.add(torso);

        const pack = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.65, 0.32), dark);
        pack.position.set(0, 1.15, -0.64);
        this.bodyGroup.add(pack);

        this._head = new THREE.Group();
        this._head.position.set(0, 1.88, 0);

        const skull = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.52, 0.62), steel);
        skull.castShadow = true;
        this._head.add(skull);

        const visor = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.18, 0.08), this.visorMat);
        visor.position.set(0, 0.02, 0.32);
        this._head.add(visor);

        const hat = this._buildSantaHat(0.9);
        hat.position.set(0, 0.27, 0);
        this._head.add(hat);
        this.bodyGroup.add(this._head);

        const armGeo = new THREE.BoxGeometry(0.22, 0.24, 0.92);
        for (const sx of [-0.68, 0.68]) {
            const arm = new THREE.Mesh(armGeo, dark);
            arm.position.set(sx, 1.05, 0.45);
            arm.castShadow = true;
            this.bodyGroup.add(arm);
        }

        const brandIdx = (this.id.length + Math.round(this.speed * 10)) % 3;
        const cargo = new THREE.Mesh(
            new THREE.BoxGeometry(0.85, 0.85, 0.85),
            this.materials.getPanettoneBox(brandIdx)
        );
        cargo.position.set(0, 1.12, 0.92);
        cargo.castShadow = true;
        this.bodyGroup.add(cargo);
    }

    animateLimbs(_dt, elapsedTime) {
        this.bodyGroup.position.y = Math.abs(Math.sin(this.walkCycle)) * 0.04;
        if (this._head) {
            this._head.rotation.y = Math.sin(elapsedTime * 1.4) * 0.16;
        }
    }
}

/**
 * Robot Inspector bípedo ágil con escáner luminoso y gorro navideño.
 */
export class InspectorWorkerRobot extends WorkerRobotBase {
    constructor(spec, materialManager) {
        super(spec, materialManager);
        this._leftLeg = null;
        this._rightLeg = null;
        this._leftArm = null;
        this._rightArm = null;
        this._head = null;
        this._build();
    }

    _build() {
        const dark = this.materials.get("darkSteel");
        const steel = this.materials.get("steel");

        const legGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.95, 10);
        legGeo.translate(0, -0.47, 0);

        this._leftLeg = new THREE.Mesh(legGeo, dark);
        this._leftLeg.position.set(-0.28, 0.95, 0);
        this._leftLeg.castShadow = true;

        this._rightLeg = new THREE.Mesh(legGeo, dark);
        this._rightLeg.position.set(0.28, 0.95, 0);
        this._rightLeg.castShadow = true;

        this.bodyGroup.add(this._leftLeg, this._rightLeg);

        const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.25, 0.52), steel);
        pelvis.position.set(0, 1.0, 0);
        this.bodyGroup.add(pelvis);

        const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.36, 0.92, 12), this.accentMat);
        torso.position.set(0, 1.56, 0);
        torso.castShadow = true;
        this.bodyGroup.add(torso);

        const armGeo = new THREE.CylinderGeometry(0.11, 0.1, 0.78, 8);
        armGeo.translate(0, -0.35, 0);

        this._leftArm = new THREE.Mesh(armGeo, steel);
        this._leftArm.position.set(-0.56, 1.88, 0);
        this._rightArm = new THREE.Mesh(armGeo, steel);
        this._rightArm.position.set(0.56, 1.88, 0);
        this.bodyGroup.add(this._leftArm, this._rightArm);

        this._head = new THREE.Group();
        this._head.position.set(0, 2.28, 0);

        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), steel);
        dome.castShadow = true;
        this._head.add(dome);

        const visor = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.16, 0.25), this.visorMat);
        visor.position.set(0, 0.02, 0.26);
        this._head.add(visor);

        const scanMat = new THREE.MeshBasicMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.13,
            depthWrite: false
        });
        const scanGeo = new THREE.ConeGeometry(0.7, 2.0, 12, 1, true);
        scanGeo.rotateX(Math.PI / 2);
        scanGeo.translate(0, 0, 1.0);
        const cone = new THREE.Mesh(scanGeo, scanMat);
        cone.position.set(0, 0.02, 0.35);
        this._head.add(cone);

        const hat = this._buildSantaHat(0.78);
        hat.position.set(0, 0.3, 0);
        this._head.add(hat);
        this.bodyGroup.add(this._head);
    }

    animateLimbs(_dt, elapsedTime) {
        const swing = Math.sin(this.walkCycle) * 0.55;
        this._leftLeg.rotation.x = swing;
        this._rightLeg.rotation.x = -swing;
        this._leftArm.rotation.x = -swing * 0.7;
        this._rightArm.rotation.x = swing * 0.7;
        this.bodyGroup.position.y = Math.abs(Math.cos(this.walkCycle)) * 0.07;

        if (this._head) {
            this._head.rotation.y = Math.sin(elapsedTime * 1.9) * 0.42;
        }
    }
}

/**
 * Robot Técnico de Mantenimiento con casco amarillo y brazo con herramienta giratoria.
 */
export class TechnicianWorkerRobot extends WorkerRobotBase {
    constructor(spec, materialManager) {
        super(spec, materialManager);
        this._toolArm = null;
        this._wheelBase = null;
        this._build();
    }

    _build() {
        const dark = this.materials.get("darkSteel");
        const steel = this.materials.get("stainless");

        // Base de 4 ruedas
        this._wheelBase = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 0.45, 12), dark);
        this._wheelBase.position.y = 0.28;
        this._wheelBase.castShadow = true;
        this.bodyGroup.add(this._wheelBase);

        const torso = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.05, 0.8), this.accentMat);
        torso.position.y = 1.05;
        torso.castShadow = true;
        this.bodyGroup.add(torso);

        const head = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.5, 0.58), steel);
        head.position.y = 1.85;
        this.bodyGroup.add(head);

        const visor = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.08), this.visorMat);
        visor.position.set(0, 1.85, 0.3);
        this.bodyGroup.add(visor);

        // Casco de seguridad industrial
        const helmet = new THREE.Mesh(
            new THREE.SphereGeometry(0.42, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
            this.materials.get("gold")
        );
        helmet.position.y = 2.02;
        this.bodyGroup.add(helmet);

        // Brazo derecho con herramienta giratoria
        this._toolArm = new THREE.Group();
        this._toolArm.position.set(0.62, 1.25, 0.35);
        const armBar = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.85), dark);
        armBar.position.z = 0.35;
        this._toolArm.add(armBar);

        const wrench = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 6, 12), steel);
        wrench.position.z = 0.85;
        this._toolArm.add(wrench);
        this.bodyGroup.add(this._toolArm);
    }

    animateLimbs(_dt, elapsedTime) {
        if (this._toolArm) {
            this._toolArm.rotation.x = Math.sin(elapsedTime * 3.2) * 0.25;
        }
    }
}

export class RobotFleetManager {
    constructor(config, materialManager) {
        this.config = config;
        this.materials = materialManager;

        this.group = new THREE.Group();
        this.group.name = "RobotFleet";
        this.robots = [];
        this.speedMultiplier = 1.0;
    }

    setSpeedMultiplier(mult) {
        this.speedMultiplier = Math.max(0.2, mult);
    }

    build() {
        for (const spec of this.config.robots.fleet) {
            let robot;
            if (spec.role === "inspector") {
                robot = new InspectorWorkerRobot(spec, this.materials);
            } else if (spec.role === "technician") {
                robot = new TechnicianWorkerRobot(spec, this.materials);
            } else {
                robot = new LoaderWorkerRobot(spec, this.materials);
            }

            this.robots.push(robot);
            this.group.add(robot.root);
        }

        return this.group;
    }

    getPrimaryRobotPosition() {
        if (this.robots.length === 0) return null;
        // Seguir al robot que cruza puentes y plazas (índice 4 o 0)
        const target = this.robots[4] || this.robots[0];
        return target.root.position;
    }

    update(dt, elapsedTime) {
        const scaledDt = dt * this.speedMultiplier;
        for (const robot of this.robots) {
            robot.update(scaledDt, elapsedTime);
        }
    }
}
