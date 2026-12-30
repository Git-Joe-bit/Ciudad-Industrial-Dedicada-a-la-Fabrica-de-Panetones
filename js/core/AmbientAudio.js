/**
 * Gestor de Audio Ambiental en bucle continuo (POO).
 * Intenta reproducir automáticamente `./assets/audio/musica_ambiente_navidad.m4a` al cargar y, si el navegador
 * bloquea el autoplay sin interacción previa, se desbloquea automáticamente al primer
 * evento del usuario (clic, tecla, rueda o botón de la interfaz).
 */
export class AmbientAudio {
    constructor(src = "./assets/audio/musica_ambiente_navidad.m4a", volume = 0.42) {
        this.src = src;
        this.audio = new Audio(src);
        this.audio.loop = true;
        this.audio.preload = "auto";
        this.audio.volume = volume;

        this.isPlaying = false;
        this.isMuted = false;
        this._unlockArmed = false;
        this._onStateChange = null;
        this._unlockHandler = this._tryUnlockPlay.bind(this);
    }

    init(onStateChange = null) {
        this._onStateChange = onStateChange;
        this._attemptPlay();
        this._armUnlockListeners();
    }

    _notify() {
        this._onStateChange?.({
            isPlaying: this.isPlaying,
            isMuted: this.isMuted
        });
    }

    async _attemptPlay() {
        try {
            await this.audio.play();
            this.isPlaying = !this.audio.paused;
            this._disarmUnlockListeners();
            this._notify();
            return true;
        } catch {
            this.isPlaying = false;
            this._notify();
            return false;
        }
    }

    async _tryUnlockPlay() {
        if (this.isPlaying || this.isMuted) return;
        const ok = await this._attemptPlay();
        if (ok) {
            this._disarmUnlockListeners();
        }
    }

    _armUnlockListeners() {
        if (this._unlockArmed) return;
        this._unlockArmed = true;
        for (const ev of ["pointerdown", "keydown", "wheel", "touchstart", "click"]) {
            window.addEventListener(ev, this._unlockHandler, { passive: true });
        }
    }

    _disarmUnlockListeners() {
        if (!this._unlockArmed) return;
        this._unlockArmed = false;
        for (const ev of ["pointerdown", "keydown", "wheel", "touchstart", "click"]) {
            window.removeEventListener(ev, this._unlockHandler);
        }
    }

    async toggle() {
        if (this.isMuted || !this.isPlaying) {
            this.isMuted = false;
            this.audio.muted = false;
            await this._attemptPlay();
        } else {
            this.isMuted = true;
            this.audio.pause();
            this.isPlaying = false;
            this._notify();
        }
        return { isPlaying: this.isPlaying, isMuted: this.isMuted };
    }
}
