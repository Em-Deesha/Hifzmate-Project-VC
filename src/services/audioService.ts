export type Reciter =
  | 'abdul_basit_murattal'
  | 'abdullah_basfar'
  | 'abdurrahmaan_alsudais'
  | 'saad_al_ghamdi'
  | 'mishary_rashid_alafasy';

class AudioService {
  private audio: HTMLAudioElement | null = null;
  private currentSurah: number = 0;
  private currentAyah: number = 0;
  private reciter: Reciter = 'abdul_basit_murattal';
  private isPlaying: boolean = false;
  private isRepeatMode: boolean = false;
  private volume: number = 0.7;
  private onAyahChangeCallbacks: ((ayah: number) => void)[] = [];

  constructor() {
    this.audio = new Audio();
    this.audio.volume = this.volume;
    
    this.audio.addEventListener('ended', () => {
      if (this.isRepeatMode) {
        this.play();
      }
    });
  }

  // Set current surah and ayah
  setSurahAyah(surah: number, ayah: number, reciter?: Reciter) {
    this.currentSurah = surah;
    this.currentAyah = ayah;
    if (reciter) {
      this.reciter = reciter;
    }
    
    if (this.audio) {
      this.audio.src = this.getAudioUrl(surah, ayah);
    }
  }

  // Get audio URL
  private getAudioUrl(surah: number, ayah: number): string {
    return `https://cdn.islamic.network/quran/audio-surah/128/${this.reciter}/${surah}/${ayah}.mp3`;
  }

  // Play audio
  async play(): Promise<void> {
    if (!this.audio) return;

    try {
      await this.audio.play();
      this.isPlaying = true;
    } catch (error) {
      console.error('Error playing audio:', error);
      this.isPlaying = false;
    }
  }

  // Pause audio
  pause(): void {
    if (this.audio) {
      this.audio.pause();
      this.isPlaying = false;
    }
  }

  // Stop audio
  stop(): void {
    if (this.audio) {
      this.audio.pause();
      this.audio.currentTime = 0;
      this.isPlaying = false;
    }
  }

  // Skip to next ayah
  async nextAyah(maxAyah: number): Promise<void> {
    if (this.currentAyah < maxAyah) {
      this.currentAyah += 1;
      this.setSurahAyah(this.currentSurah, this.currentAyah);
      this.notifyAyahChange(this.currentAyah);
      
      if (this.isPlaying) {
        await this.play();
      }
    }
  }

  // Skip to previous ayah
  async previousAyah(): Promise<void> {
    if (this.currentAyah > 1) {
      this.currentAyah -= 1;
      this.setSurahAyah(this.currentSurah, this.currentAyah);
      this.notifyAyahChange(this.currentAyah);
      
      if (this.isPlaying) {
        await this.play();
      }
    }
  }

  // Set volume (0-1)
  setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.audio) {
      this.audio.volume = this.volume;
    }
  }

  // Get current volume
  getVolume(): number {
    return this.volume;
  }

  // Toggle repeat mode
  toggleRepeat(): void {
    this.isRepeatMode = !this.isRepeatMode;
  }

  // Get repeat mode status
  getRepeatMode(): boolean {
    return this.isRepeatMode;
  }

  // Set reciter
  setReciter(reciter: Reciter): void {
    this.reciter = reciter;
    if (this.currentSurah && this.currentAyah) {
      this.setSurahAyah(this.currentSurah, this.currentAyah, reciter);
    }
  }

  // Get current reciter
  getReciter(): Reciter {
    return this.reciter;
  }

  // Get current playing status
  getIsPlaying(): boolean {
    return this.isPlaying;
  }

  // Get current surah and ayah
  getCurrent(): { surah: number; ayah: number } {
    return { surah: this.currentSurah, ayah: this.currentAyah };
  }

  // Subscribe to ayah changes
  onAyahChange(callback: (ayah: number) => void): () => void {
    this.onAyahChangeCallbacks.push(callback);
    return () => {
      this.onAyahChangeCallbacks = this.onAyahChangeCallbacks.filter(
        (cb) => cb !== callback
      );
    };
  }

  // Notify ayah change
  private notifyAyahChange(ayah: number): void {
    this.onAyahChangeCallbacks.forEach((callback) => callback(ayah));
  }

  // Cleanup
  destroy(): void {
    this.stop();
    if (this.audio) {
      this.audio.src = '';
      this.audio = null;
    }
    this.onAyahChangeCallbacks = [];
  }
}

export const audioService = new AudioService();

