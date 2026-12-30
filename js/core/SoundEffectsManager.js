/**
 * Gestor de Audio Espacial y Efectos Sonoros (POO, Web Audio API procedural).
 * No requiere archivos externos: genera efectos suaves atenuados por distancia:
 * - Zumbido industrial al acercarse a las mega-fábricas (más rápido en Modo Turbo)
 * - Crujido cálido cerca de fogatas
 * - Silbato armónico del tren navideño al pasar cerca
 * - Campanas/chimes al interactuar [E], recoger cajas doradas o hablar con NPCs
 * - Estallidos suaves de fuegos artificiales y sonidos del minijuego de Calidad
 */
export class SoundEffectsManager {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.enabled = true;
        this._unlocked = false;

        this._factoryHumOsc = null;
        this._factoryHumGain = null;
        this._trainWhistleTimer = 4.0;
        this._fireCrackleTimer = 0.4;
        this._unlockHandler = this._unlock.bind(this);
    }

    init() {
        for (const ev of ["pointerdown", "keydown", "click", "touchstart"]) {
            window.addEventListener(ev, this._unlockHandler, { passive: true });
        }
    }

    _unlock() {
        if (this._unlocked) return;
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            this.ctx = new AudioCtx();
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.value = this.enabled ? 0.5 : 0;
            this.masterGain.connect(this.ctx.destination);

            // Zumbido sutil industrial continuo (se modula por distancia)
            this._factoryHumOsc = this.ctx.createOscillator();
            this._factoryHumOsc.type = "triangle";
            this._factoryHumOsc.frequency.value = 64;
            const filter = this.ctx.createBiquadFilter();
            filter.type = "lowpass";
            filter.frequency.value = 180;
            this._factoryHumGain = this.ctx.createGain();
            this._factoryHumGain.gain.value = 0;

            this._factoryHumOsc.connect(filter);
            filter.connect(this._factoryHumGain);
            this._factoryHumGain.connect(this.masterGain);
            this._factoryHumOsc.start();

            this._unlocked = true;
            for (const ev of ["pointerdown", "keydown", "click", "touchstart"]) {
                window.removeEventListener(ev, this._unlockHandler);
            }
        } catch {
            // Navegador sin AudioContext disponible
        }
    }

    setEnabled(enabled) {
        this.enabled = Boolean(enabled);
        if (this.masterGain && this.ctx) {
            this.masterGain.gain.setTargetAtTime(this.enabled ? 0.5 : 0, this.ctx.currentTime, 0.08);
        }
    }

    _ready() {
        if (!this.enabled || !this.ctx || !this.masterGain) return false;
        if (this.ctx.state === "suspended") {
            this.ctx.resume().catch(() => {});
        }
        return true;
    }

    /**
     * Campana / chime navideño suave para interacciones [E] y recompensas.
     */
    playChime(pitch = 1.0) {
        if (!this._ready()) return;
        const now = this.ctx.currentTime;
        const notes = [523.25 * pitch, 659.25 * pitch, 783.99 * pitch];
        notes.forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(freq, now + i * 0.07);
            g.gain.setValueAtTime(0.001, now + i * 0.07);
            g.gain.exponentialRampToValueAtTime(0.11, now + i * 0.07 + 0.02);
            g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.48);
            osc.connect(g);
            g.connect(this.masterGain);
            osc.start(now + i * 0.07);
            osc.stop(now + i * 0.07 + 0.52);
        });
    }

    playQuestComplete() {
        if (!this._ready()) return;
        const now = this.ctx.currentTime;
        const chord = [523.25, 659.25, 783.99, 1046.5];
        chord.forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = "triangle";
            osc.frequency.setValueAtTime(freq, now + i * 0.09);
            g.gain.setValueAtTime(0.001, now + i * 0.09);
            g.gain.exponentialRampToValueAtTime(0.13, now + i * 0.09 + 0.025);
            g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.85);
            osc.connect(g);
            g.connect(this.masterGain);
            osc.start(now + i * 0.09);
            osc.stop(now + i * 0.09 + 0.9);
        });
    }

    playQualityResult(ok = true) {
        if (!this._ready()) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = ok ? "sine" : "sawtooth";
        osc.frequency.setValueAtTime(ok ? 698.46 : 196, now);
        osc.frequency.exponentialRampToValueAtTime(ok ? 1046.5 : 130, now + 0.14);
        g.gain.setValueAtTime(0.001, now);
        g.gain.exponentialRampToValueAtTime(ok ? 0.12 : 0.08, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.25);
    }

    playFireworkPop(gainScale = 1.0) {
        if (!this._ready()) return;
        const now = this.ctx.currentTime;
        const dur = 0.28;
        const bufSize = Math.floor(this.ctx.sampleRate * dur);
        const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.22));
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buf;

        const filter = this.ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.value = 600 + Math.random() * 700;

        const g = this.ctx.createGain();
        g.gain.value = Math.min(0.22, 0.14 * gainScale);

        src.connect(filter);
        filter.connect(g);
        g.connect(this.masterGain);
        src.start(now);
    }

    playTrainWhistle(distFactor = 0.6) {
        if (!this._ready() || distFactor <= 0.04) return;
        const now = this.ctx.currentTime;
        for (const freq of [392, 493.88]) {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = "triangle";
            osc.frequency.setValueAtTime(freq, now);
            g.gain.setValueAtTime(0.001, now);
            g.gain.exponentialRampToValueAtTime(0.08 * distFactor, now + 0.08);
            g.gain.exponentialRampToValueAtTime(0.08 * distFactor, now + 0.42);
            g.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
            osc.connect(g);
            g.connect(this.masterGain);
            osc.start(now);
            osc.stop(now + 0.75);
        }
    }

    _playCrackle(vol) {
        if (!this._ready() || vol <= 0.01) return;
        const now = this.ctx.currentTime;
        const len = Math.floor(this.ctx.sampleRate * 0.04);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
            data[i] = (Math.random() * 2 - 1) * (1 - i / len);
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const g = this.ctx.createGain();
        g.gain.value = vol;
        src.connect(g);
        g.connect(this.masterGain);
        src.start(now);
    }

    /**
     * Actualiza atenuación espacial en tiempo real respecto a la posición de la cámara.
     */
    update(dt, listenerPos, { trainPos = null, factoryPositions = [], campfirePositions = [], turboActive = false } = {}) {
        if (!this._ready() || !listenerPos) return;

        // 1) Zumbido suave de fábrica según proximidad a las Mega-Fábricas
        if (this._factoryHumGain && this._factoryHumOsc) {
            let minFDist = 9999;
            for (const fp of factoryPositions) {
                const d = listenerPos.distanceTo(fp);
                if (d < minFDist) minFDist = d;
            }
            const prox = Math.max(0, 1 - minFDist / 58);
            const targetGain = prox * prox * (turboActive ? 0.095 : 0.055);
            this._factoryHumGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.12);
            this._factoryHumOsc.frequency.setTargetAtTime(turboActive ? 92 : 64, this.ctx.currentTime, 0.15);
        }

        // 2) Silbato ocasional del tren navideño cuando pasa cerca
        if (trainPos) {
            const td = listenerPos.distanceTo(trainPos);
            this._trainWhistleTimer -= dt;
            if (td < 95 && this._trainWhistleTimer <= 0) {
                this.playTrainWhistle(Math.max(0, 1 - td / 95));
                this._trainWhistleTimer = 14 + Math.random() * 10;
            }
        }

        // 3) Crujido cálido de fogata cuando el jugador está muy cerca
        this._fireCrackleTimer -= dt;
        if (this._fireCrackleTimer <= 0 && campfirePositions.length > 0) {
            let minCDist = 9999;
            for (const cp of campfirePositions) {
                const d = listenerPos.distanceTo(cp);
                if (d < minCDist) minCDist = d;
            }
            if (minCDist < 18) {
                const vol = (1 - minCDist / 18) * 0.045;
                this._playCrackle(vol);
            }
            this._fireCrackleTimer = 0.25 + Math.random() * 0.65;
        }
    }
}
