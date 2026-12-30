import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

/**
 * Gestor de cámara multi-modo con movimiento suave e inercia (POO):
 * - Modo Orbital: OrbitControls + WASD (costados), Q/Espacio (subir), C/Shift (bajar)
 * - Modo Dios: Vuelo libre 360° con inercia, arrastrar para mirar (sin atrapar cursor),
 *   WASD/Flechas (costados/avance), Espacio/Q (subir), C/Ctrl (bajar), Shift (turbo)
 * - Modo Turista: Caminar realista sobre mesetas, caminos, puentes y escaleras interiores,
 *   Shift para correr, Espacio para saltar, E para interactuar
 */
export class CameraManager {
    constructor(domElement, config) {
        this.domElement = domElement;
        this.config = config;
        const c = config.cameras;

        const aspect = (domElement.clientWidth || window.innerWidth) /
            Math.max(1, domElement.clientHeight || window.innerHeight);

        this.camera = new THREE.PerspectiveCamera(c.fov, aspect, c.near, c.far);

        this.controls = new OrbitControls(this.camera, domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.07;
        this.controls.minDistance = 4;
        this.controls.maxDistance = 1650;
        this.controls.maxPolarAngle = Math.PI * 0.65;

        this.activePreset = "overview";
        this.cinemaOrbit = false;
        this.followTargetFn = null;
        this.groundHeightFn = null;
        this.collisionWorld = null;
        this.movementMode = "orbit";
        this._verticalVelocity = 0;
        this._isFollowing = false;

        this._rideTargetMesh = null;
        this._rideExitPos = null;

        this.exploreMode = false;
        this._yaw = 0;
        this._pitch = 0;
        this._isDraggingLook = false;
        this._lastMouse = { x: 0, y: 0 };

        // Velocidad suavizada para desplazamientos fluidos
        this._velocity = new THREE.Vector3();
        this._transition = null;
        this._keys = new Set();

        this._bindInputs();
        this.applyPreset("overview", true);
    }

    _bindInputs() {
        window.addEventListener("keydown", (e) => {
            if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
            this._keys.add(e.key.toLowerCase());
        });
        window.addEventListener("keyup", (e) => {
            this._keys.delete(e.key.toLowerCase());
        });

        this.domElement.addEventListener("mousedown", (e) => {
            if (!this.exploreMode) return;
            if (e.button === 0 || e.button === 2) {
                this._isDraggingLook = true;
                this._lastMouse = { x: e.clientX, y: e.clientY };
            }
        });

        // Doble clic en Modo Turista activa Pointer Lock cómodo si el usuario lo prefiere
        this.domElement.addEventListener("dblclick", () => {
            if (this.movementMode === "tourist" && document.pointerLockElement !== this.domElement && this.domElement.requestPointerLock) {
                this.domElement.requestPointerLock();
            }
        });

        window.addEventListener("mouseup", () => {
            this._isDraggingLook = false;
        });

        window.addEventListener("mousemove", (e) => {
            if (!this.exploreMode) return;
            let dx = 0;
            let dy = 0;

            if (document.pointerLockElement === this.domElement) {
                dx = e.movementX;
                dy = e.movementY;
            } else if (this._isDraggingLook) {
                dx = e.clientX - this._lastMouse.x;
                dy = e.clientY - this._lastMouse.y;
                this._lastMouse = { x: e.clientX, y: e.clientY };
            } else {
                return;
            }

            this._yaw -= dx * 0.0028;
            this._pitch = THREE.MathUtils.clamp(this._pitch - dy * 0.0028, -Math.PI * 0.46, Math.PI * 0.46);
        });

        // Zoom / avance suave con rueda del mouse en Modo Dios
        this.domElement.addEventListener("wheel", (e) => {
            if (!this.exploreMode || this.movementMode !== "god") return;
            const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
            this.camera.position.addScaledVector(forward, -Math.sign(e.deltaY) * 8.5);
        }, { passive: true });
    }

    setFollowProvider(fn) {
        this.followTargetFn = fn;
    }

    setGroundHeightProvider(fn) {
        this.groundHeightFn = fn;
    }

    setCollisionWorld(world) {
        this.collisionWorld = world;
    }

    setMovementMode(mode) {
        if (mode !== "tourist") {
            this._rideTargetMesh = null;
        }
        this.movementMode = mode;
        this.setExploreMode(mode === "god" || mode === "tourist");
    }

    isRiding() {
        return Boolean(this._rideTargetMesh);
    }

    toggleRideCabin(cabinMesh, exitPos) {
        if (this._rideTargetMesh) {
            this._rideTargetMesh = null;
            if (this._rideExitPos) {
                this.camera.position.copy(this._rideExitPos);
            }
            this._rideExitPos = null;
            return false;
        }
        this._rideTargetMesh = cabinMesh;
        this._rideExitPos = exitPos ? exitPos.clone() : this.camera.position.clone();
        return true;
    }

    setCinemaOrbit(enabled) {
        this.cinemaOrbit = Boolean(enabled);
        this.controls.autoRotate = this.cinemaOrbit;
        this.controls.autoRotateSpeed = 0.75;
    }

    setExploreMode(enabled) {
        this.exploreMode = Boolean(enabled);
        if (this.exploreMode && this.movementMode === "orbit") this.movementMode = "god";
        if (!this.exploreMode) this.movementMode = "orbit";
        this.controls.enabled = !this.exploreMode;
        this._transition = null;
        this._isFollowing = false;
        this._velocity.set(0, 0, 0);

        if (this.exploreMode) {
            this.setCinemaOrbit(false);
            const euler = new THREE.Euler().setFromQuaternion(this.camera.quaternion, "YXZ");
            this._yaw = euler.y;
            this._pitch = euler.x;
            this._verticalVelocity = 0;

            if (this.movementMode === "tourist" && this.camera.position.y > 90) {
                this.camera.position.set(2, 43.9, 14);
                this._yaw = 0.18;
                this._pitch = -0.04;
            }
        } else if (document.pointerLockElement === this.domElement && document.exitPointerLock) {
            document.exitPointerLock();
        }
    }

    /**
     * Teletransporta al turista al punto caminable del distrito manteniendo Modo Turista activo.
     */
    teleportTouristToPreset(name) {
        const preset = this.config.cameras.presets[name];
        if (!preset) return;
        const tx = preset.target.x;
        const tz = preset.target.z + 18;
        const supportY = this.collisionWorld
            ? this.collisionWorld.getSupportHeightAt(tx, tz, 999)
            : (this.groundHeightFn?.(tx, tz) ?? 42);
        this.camera.position.set(tx, supportY + 1.8, tz);
        this._verticalVelocity = 0;
        const lookDir = new THREE.Vector3(preset.target.x - tx, 0, preset.target.z - tz).normalize();
        this._yaw = Math.atan2(-lookDir.x, -lookDir.z);
        this._pitch = 0;
    }

    applyPreset(name, instant = false) {
        const preset = this.config.cameras.presets[name];
        if (!preset) return;

        if (this.movementMode === "tourist") {
            this.activePreset = name;
            this.teleportTouristToPreset(name);
            return;
        }

        if (this.exploreMode) {
            this.setExploreMode(false);
        }

        this.activePreset = name;
        this._isFollowing = (name === "sleigh");

        const targetPos = new THREE.Vector3(preset.position.x, preset.position.y, preset.position.z);
        const targetLook = new THREE.Vector3(preset.target.x, preset.target.y, preset.target.z);

        if (instant) {
            this.camera.position.copy(targetPos);
            this.controls.target.copy(targetLook);
            this.controls.update();
            this._transition = null;
            return;
        }

        this._transition = {
            fromPos: this.camera.position.clone(),
            fromTarget: this.controls.target.clone(),
            toPos: targetPos,
            toTarget: targetLook,
            progress: 0,
            duration: 0.9
        };
    }

    resize(width, height) {
        this.camera.aspect = width / Math.max(1, height);
        this.camera.updateProjectionMatrix();
    }

    update(dt) {
        if (this.exploreMode) {
            this._updateFreeExploration(dt);
            return;
        }

        if (this._transition) {
            this._transition.progress += dt / this._transition.duration;
            const t = Math.min(1, this._transition.progress);
            const ease = 1 - Math.pow(1 - t, 3);

            this.camera.position.lerpVectors(this._transition.fromPos, this._transition.toPos, ease);
            this.controls.target.lerpVectors(this._transition.fromTarget, this._transition.toTarget, ease);

            if (t >= 1) {
                this._transition = null;
            }
        }

        if (this._isFollowing && !this._transition && this.followTargetFn) {
            const targetPos = this.followTargetFn();
            if (targetPos) {
                const desiredTarget = new THREE.Vector3(targetPos.x, targetPos.y + 1.8, targetPos.z);
                if (this.controls.target.distanceTo(desiredTarget) > 65) {
                    const offset = new THREE.Vector3(24, 14, 28);
                    this.controls.target.copy(desiredTarget);
                    this.camera.position.copy(desiredTarget).add(offset);
                } else {
                    const delta = desiredTarget.clone().sub(this.controls.target);
                    delta.multiplyScalar(Math.min(1, dt * 8.0));
                    this.controls.target.add(delta);
                    this.camera.position.add(delta);
                }
            }
        }

        this._updateOrbitalPan(dt);
        this.controls.update();
    }

    _updateFreeExploration(dt) {
        const euler = new THREE.Euler(this._pitch, this._yaw, 0, "YXZ");
        this.camera.quaternion.setFromEuler(euler);

        if (this._rideTargetMesh) {
            this.camera.position.set(
                this._rideTargetMesh.position.x,
                this._rideTargetMesh.position.y - 2.6,
                this._rideTargetMesh.position.z
            );
            if (this._keys.has(" ")) {
                this.toggleRideCabin(null);
            }
            return;
        }

        const forward = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(0, this._yaw, 0));
        const right = new THREE.Vector3(1, 0, 0).applyEuler(new THREE.Euler(0, this._yaw, 0));

        let moveF = 0;
        let moveR = 0;
        let moveY = 0;

        if (this._keys.has("w") || this._keys.has("arrowup")) moveF += 1;
        if (this._keys.has("s") || this._keys.has("arrowdown")) moveF -= 1;
        if (this._keys.has("d") || this._keys.has("arrowright")) moveR += 1;
        if (this._keys.has("a") || this._keys.has("arrowleft")) moveR -= 1;

        const tourist = this.movementMode === "tourist";

        if (!tourist) {
            if (this._keys.has(" ") || this._keys.has("q") || this._keys.has("pageup")) moveY += 1;
            if (this._keys.has("c") || this._keys.has("control") || this._keys.has("pagedown")) moveY -= 1;

            const baseSpeed = this._keys.has("shift") ? 72 : 30;
            const desired = new THREE.Vector3()
                .addScaledVector(forward, moveF)
                .addScaledVector(right, moveR);
            if (desired.lengthSq() > 0) desired.normalize();
            desired.y = moveY;
            desired.multiplyScalar(baseSpeed);

            const smooth = 1 - Math.exp(-10 * dt);
            this._velocity.lerp(desired, smooth);
            this.camera.position.addScaledVector(this._velocity, dt);
            return;
        }

        // Modo Turista: caminar/correr por caminos, puentes y edificios (sin volar)
        const walkSpeed = this._keys.has("shift") ? 13.5 : 7.0;
        const desiredWalk = new THREE.Vector3()
            .addScaledVector(forward, moveF)
            .addScaledVector(right, moveR);
        if (desiredWalk.lengthSq() > 0) desiredWalk.normalize().multiplyScalar(walkSpeed);

        const smoothWalk = 1 - Math.exp(-14 * dt);
        this._velocity.lerp(desiredWalk, smoothWalk);
        this.camera.position.x += this._velocity.x * dt;
        this.camera.position.z += this._velocity.z * dt;

        if (this.collisionWorld) this.collisionWorld.resolveHorizontal(this.camera.position);

        const footY = this.camera.position.y - 1.75;
        const supportY = this.collisionWorld
            ? this.collisionWorld.getSupportHeightAt(this.camera.position.x, this.camera.position.z, footY + 0.65)
            : (this.groundHeightFn?.(this.camera.position.x, this.camera.position.z) ?? 0);

        const onGround = footY <= supportY + 0.22 && this._verticalVelocity <= 0.1;
        if (onGround) {
            // Subida suave en rampas, puentes y escalones
            this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, supportY + 1.75, Math.min(1, dt * 18));
            this._verticalVelocity = 0;
        }

        if (this._keys.has(" ") && onGround) {
            this._verticalVelocity = 8.2;
            this.camera.position.y += this._verticalVelocity * dt;
        } else if (!onGround) {
            this._verticalVelocity -= 21.0 * dt;
            this.camera.position.y += this._verticalVelocity * dt;
        }

        if (this.camera.position.y < supportY + 1.75) {
            this.camera.position.y = supportY + 1.75;
            this._verticalVelocity = 0;
        }
    }

    _updateOrbitalPan(dt) {
        let forward = 0;
        let right = 0;
        let vertical = 0;

        if (this._keys.has("w") || this._keys.has("arrowup")) forward += 1;
        if (this._keys.has("s") || this._keys.has("arrowdown")) forward -= 1;
        if (this._keys.has("d") || this._keys.has("arrowright")) right += 1;
        if (this._keys.has("a") || this._keys.has("arrowleft")) right -= 1;
        if (this._keys.has(" ") || this._keys.has("q") || this._keys.has("pageup")) vertical += 1;
        if (this._keys.has("c") || this._keys.has("control") || this._keys.has("pagedown")) vertical -= 1;

        if (forward === 0 && right === 0 && vertical === 0) return;

        this._transition = null;
        this._isFollowing = false;

        const speed = (this._keys.has("shift") ? 115 : 54) * dt;
        const dir = new THREE.Vector3();
        this.camera.getWorldDirection(dir);
        dir.y = 0;
        if (dir.lengthSq() > 0.0001) dir.normalize();

        const side = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();

        const move = new THREE.Vector3()
            .addScaledVector(dir, forward * speed)
            .addScaledVector(side, right * speed)
            .add(new THREE.Vector3(0, vertical * speed * 0.85, 0));

        this.camera.position.add(move);
        this.controls.target.add(move);
    }
}
