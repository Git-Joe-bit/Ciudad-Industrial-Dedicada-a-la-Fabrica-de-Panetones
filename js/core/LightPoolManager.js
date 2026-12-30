import * as THREE from "three";

/**
 * Pool de Luces Dinámicas por Proximidad (POO).
 * Reemplaza decenas de PointLights estáticas por un máximo de 4 luces reales en GPU
 * asignadas dinámicamente a los puntos luminosos más cercanos a la cámara.
 */
export class LightPoolManager {
    constructor(scene, poolSize = 4) {
        this.scene = scene;
        this.emitters = [];
        this.pool = [];

        for (let i = 0; i < poolSize; i++) {
            const light = new THREE.PointLight(0xffcf87, 0, 28, 1.5);
            light.castShadow = false;
            this.scene.add(light);
            this.pool.push(light);
        }
    }

    /**
     * Registra un emisor virtual { position, color, intensity, distance, getIntensity? }.
     */
    registerEmitter(spec) {
        const entry = {
            position: spec.position.clone(),
            color: new THREE.Color(spec.color ?? 0xffcf87),
            intensity: spec.intensity ?? 16,
            distance: spec.distance ?? 24,
            getIntensity: spec.getIntensity ?? null
        };
        this.emitters.push(entry);
        return entry;
    }

    update(cameraPos, elapsedTime, nightFactor) {
        if (this.emitters.length === 0) return;

        // Ordenar solo los emisores cercanos (< 85m) por distancia cuadrada a la cámara
        const maxDistSq = 85 * 85;
        const candidates = [];

        for (let i = 0; i < this.emitters.length; i++) {
            const e = this.emitters[i];
            const distSq = cameraPos.distanceToSquared(e.position);
            if (distSq > maxDistSq) continue;

            const intensity = e.getIntensity
                ? e.getIntensity(elapsedTime, nightFactor)
                : e.intensity;
            if (intensity <= 0.1) continue;

            candidates.push({ emitter: e, distSq, intensity });
        }

        candidates.sort((a, b) => a.distSq - b.distSq);

        for (let i = 0; i < this.pool.length; i++) {
            const light = this.pool[i];
            if (i < candidates.length) {
                const c = candidates[i];
                light.position.copy(c.emitter.position);
                light.color.copy(c.emitter.color);
                light.intensity = c.intensity;
                light.distance = c.emitter.distance;
            } else {
                light.intensity = 0;
            }
        }
    }
}
