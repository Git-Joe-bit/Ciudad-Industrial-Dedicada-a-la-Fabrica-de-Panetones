import * as THREE from "three";

/**
 * Controlador de Tour Guiado automático por los puntos clave de la Ciudad Panetonera (POO).
 * Desplaza la cámara suavemente entre paradas narradas con subtítulos en pantalla.
 */
export class GuidedTour {
    constructor(config, cameraManager, uiCallbacks) {
        this.stops = config.guidedTour || [];
        this.cameraManager = cameraManager;
        this.ui = uiCallbacks;

        this.active = false;
        this.currentIndex = 0;
        this._timer = 0;
        this._fromPos = new THREE.Vector3();
        this._fromTarget = new THREE.Vector3();
        this._toPos = new THREE.Vector3();
        this._toTarget = new THREE.Vector3();
        this._lerpTime = 0;
        this._lerpDuration = 1.8;
    }

    start() {
        if (this.stops.length === 0) return;
        this.active = true;
        this.cameraManager.setMovementMode("orbit");
        this.cameraManager.setCinemaOrbit(false);
        this.goToStop(0);
    }

    stop() {
        if (!this.active) return;
        this.active = false;
        this.ui.onStop?.();
    }

    nextStop() {
        if (!this.active) return;
        const next = (this.currentIndex + 1) % this.stops.length;
        this.goToStop(next);
    }

    goToStop(index) {
        this.currentIndex = index;
        const stop = this.stops[index];
        this._timer = stop.duration ?? 5.0;
        this._lerpTime = 0;

        this._fromPos.copy(this.cameraManager.camera.position);
        this._fromTarget.copy(this.cameraManager.controls.target);
        this._toPos.set(stop.position.x, stop.position.y, stop.position.z);
        this._toTarget.set(stop.target.x, stop.target.y, stop.target.z);

        this.ui.onUpdate?.(stop, index, this.stops.length);
    }

    update(dt) {
        if (!this.active) return;

        if (this._lerpTime < this._lerpDuration) {
            this._lerpTime = Math.min(this._lerpDuration, this._lerpTime + dt);
            const t = this._lerpTime / this._lerpDuration;
            const ease = 1 - Math.pow(1 - t, 3);

            this.cameraManager.camera.position.lerpVectors(this._fromPos, this._toPos, ease);
            this.cameraManager.controls.target.lerpVectors(this._fromTarget, this._toTarget, ease);
            this.cameraManager.controls.update();
        } else {
            this._timer -= dt;
            if (this._timer <= 0) {
                this.nextStop();
            }
        }
    }
}
