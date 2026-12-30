/**
 * Espectáculo Nocturno Sincronizado de Medianoche (00:00) (POO).
 * Se dispara automáticamente cuando el reloj cruza las 00:00 (worldTime < 0.04) o
 * manualmente desde el HUD (`✨ Show 00:00` / tecla `O`):
 * - Lanza ráfagas sincronizadas de fuegos artificiales sobre Ciudadela Titán y Plaza Central
 * - Pulsa el Bloom y la iluminación de la ciudad al ritmo (~120 BPM)
 * - Acelera brevemente la Gran Noria y balizas giratorias
 */
export class MidnightShowManager {
    constructor(hooks = {}) {
        this.hooks = hooks; // { onBurst, onPulseBloom, onSetLandmarksSpeed, onBanner, onFanfare }
        this.active = false;
        this._showTimer = 0;
        this._burstTimer = 0;
        this._beatAccum = 0;
        this._prevWorldTime = 0.5;
        this.duration = 12.0;
    }

    startManual() {
        this._beginShow("✨ ¡Espectáculo Sincronizado de Medianoche en vivo!");
    }

    _beginShow(msg) {
        this.active = true;
        this._showTimer = this.duration;
        this._burstTimer = 0.15;
        this._beatAccum = 0;
        this.hooks.onSetLandmarksSpeed?.(2.8);
        this.hooks.onBanner?.(msg, true);
        this.hooks.onFanfare?.();
    }

    _endShow() {
        this.active = false;
        this.hooks.onSetLandmarksSpeed?.(1.0);
        this.hooks.onPulseBloom?.(1.0);
        this.hooks.onBanner?.("", false);
    }

    update(dt, worldTime) {
        // Detectar cruce real de medianoche (0.98 -> 0.02)
        if (!this.active && this._prevWorldTime > 0.94 && worldTime < 0.06) {
            this._beginShow("🕛 ¡00:00 Medianoche Alpina! Gran Show de Luces y Fuegos");
        }
        this._prevWorldTime = worldTime;

        if (!this.active) return;

        this._showTimer -= dt;
        this._burstTimer -= dt;
        this._beatAccum += dt;

        // Pulso rítmico suave a 120 BPM (2 pulsos/seg)
        const beat = 0.5 + 0.5 * Math.sin(this._beatAccum * Math.PI * 4);
        this.hooks.onPulseBloom?.(1.15 + beat * 0.85);

        if (this._burstTimer <= 0) {
            this.hooks.onBurst?.();
            this._burstTimer = 0.72;
        }

        if (this._showTimer <= 0) {
            this._endShow();
        }
    }
}
