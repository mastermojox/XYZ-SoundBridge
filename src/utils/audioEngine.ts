export type TestSourceType = 'chord' | 'sine' | 'sweep' | 'pink' | 'file';

export class SoundBridgeWebAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private panner: StereoPannerNode | null = null;
  private delayNode: DelayNode | null = null;
  private analyser: AnalyserNode | null = null;
  private sourceStopper: (() => void) | null = null;
  private audioElement: HTMLAudioElement | null = null;
  private fileNode: MediaElementAudioSourceNode | null = null;
  private currentObjectUrl: string | null = null;
  private isPlaying = false;
  private volume = 0.6;
  private muted = false;
  private pan = 0;
  private delayMs = 8;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx({ latencyHint: 'interactive' });

      this.delayNode = this.ctx.createDelay(0.5);
      this.delayNode.delayTime.value = Math.min(this.delayMs, 400) / 1000;

      this.panner = this.ctx.createStereoPanner();
      this.panner.pan.value = this.pan;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 1024;
      this.analyser.smoothingTimeConstant = 0.78;

      this.delayNode.connect(this.panner);
      this.panner.connect(this.masterGain);
      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setVolume(value: number) {
    this.volume = Math.max(0, Math.min(1, value));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.02,
      );
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : this.volume,
        this.ctx.currentTime,
        0.02,
      );
    }
  }

  public setPan(pan: number) {
    this.pan = Math.max(-1, Math.min(1, pan));
    if (this.panner && this.ctx) {
      this.panner.pan.setTargetAtTime(this.pan, this.ctx.currentTime, 0.02);
    }
  }

  public setLatencyMs(ms: number) {
    this.delayMs = Math.max(0, Math.min(400, ms));
    if (this.delayNode && this.ctx) {
      // Only add gentle audible delay capped reasonably so UI stays responsive
      this.delayNode.delayTime.setTargetAtTime(this.delayMs / 1000, this.ctx.currentTime, 0.04);
    }
  }

  public start(type: TestSourceType, file?: File | null) {
    this.stop();
    const ctx = this.ensureContext();
    const input = this.delayNode!;

    if (type === 'sine') {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 440;
      env.gain.setValueAtTime(0.001, ctx.currentTime);
      env.gain.linearRampToValueAtTime(0.32, ctx.currentTime + 0.08);
      osc.connect(env);
      env.connect(input);
      osc.start();
      this.sourceStopper = () => {
        try {
          osc.stop();
          osc.disconnect();
          env.disconnect();
        } catch {
          // ignore
        }
      };
    } else if (type === 'chord') {
      // Warm stereo test chord with subtle pulse for checking speaker & AirPods clarity
      const freqs = [220, 277.18, 329.63, 440];
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.001, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0.28, ctx.currentTime + 0.12);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1600;

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 1.4;
      lfoGain.gain.value = 450;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();

      const oscs = freqs.map((f, idx) => {
        const o = ctx.createOscillator();
        o.type = idx % 2 === 0 ? 'triangle' : 'sine';
        o.frequency.value = f;
        o.detune.value = (idx - 1.5) * 4;
        const g = ctx.createGain();
        g.gain.value = 0.28 / freqs.length;
        o.connect(g);
        g.connect(filter);
        o.start();
        return o;
      });

      filter.connect(master);
      master.connect(input);

      this.sourceStopper = () => {
        try {
          lfo.stop();
          oscs.forEach((o) => {
            o.stop();
            o.disconnect();
          });
          filter.disconnect();
          master.disconnect();
        } catch {
          // ignore
        }
      };
    } else if (type === 'sweep') {
      // Alternates Left/Right channels with distinct pitch so user can test stereo headphones/AirPods
      const osc = ctx.createOscillator();
      const stereo = ctx.createStereoPanner();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 392;
      env.gain.value = 0.001;
      osc.connect(env);
      env.connect(stereo);
      stereo.connect(input);
      osc.start();

      let side = -1;
      const pulse = () => {
        if (!this.ctx) return;
        const now = this.ctx.currentTime;
        stereo.pan.setValueAtTime(side, now);
        osc.frequency.setValueAtTime(side < 0 ? 392 : 523.25, now);
        env.gain.cancelScheduledValues(now);
        env.gain.setValueAtTime(0.001, now);
        env.gain.linearRampToValueAtTime(0.32, now + 0.03);
        env.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
        side = -side;
      };
      pulse();
      const timer = window.setInterval(pulse, 750);

      this.sourceStopper = () => {
        window.clearInterval(timer);
        try {
          osc.stop();
          osc.disconnect();
          env.disconnect();
          stereo.disconnect();
        } catch {
          // ignore
        }
      };
    } else if (type === 'pink') {
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(2, bufferSize, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const out = buffer.getChannelData(ch);
        let b0 = 0,
          b1 = 0,
          b2 = 0,
          b3 = 0,
          b4 = 0,
          b5 = 0,
          b6 = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.05;
          b6 = white * 0.115926;
        }
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      noise.connect(input);
      noise.start();
      this.sourceStopper = () => {
        try {
          noise.stop();
          noise.disconnect();
        } catch {
          // ignore
        }
      };
    } else if (type === 'file' && file) {
      if (this.currentObjectUrl) {
        URL.revokeObjectURL(this.currentObjectUrl);
      }
      this.currentObjectUrl = URL.createObjectURL(file);
      const audio = new Audio(this.currentObjectUrl);
      audio.loop = true;
      audio.crossOrigin = 'anonymous';
      const node = ctx.createMediaElementSource(audio);
      node.connect(input);
      void audio.play();
      this.audioElement = audio;
      this.fileNode = node;
      this.sourceStopper = () => {
        try {
          audio.pause();
          node.disconnect();
        } catch {
          // ignore
        }
      };
    }

    this.isPlaying = true;
  }

  public stop() {
    if (this.sourceStopper) {
      this.sourceStopper();
      this.sourceStopper = null;
    }
    if (this.audioElement) {
      this.audioElement.pause();
      this.audioElement = null;
    }
    if (this.fileNode) {
      this.fileNode.disconnect();
      this.fileNode = null;
    }
    this.isPlaying = false;
  }

  public getWaveform(target: Uint8Array<ArrayBuffer>): number {
    if (!this.analyser || !this.isPlaying) {
      target.fill(128);
      return 0;
    }
    this.analyser.getByteTimeDomainData(target);
    let sumSq = 0;
    for (let i = 0; i < target.length; i++) {
      const normalized = (target[i] - 128) / 128;
      sumSq += normalized * normalized;
    }
    return Math.min(1, Math.sqrt(sumSq / target.length) * 3.2);
  }

  public dispose() {
    this.stop();
    if (this.currentObjectUrl) {
      URL.revokeObjectURL(this.currentObjectUrl);
      this.currentObjectUrl = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
