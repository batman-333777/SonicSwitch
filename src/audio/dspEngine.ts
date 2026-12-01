import { FREQ_BANDS } from '../data/audioData';
import { DemoTrackId } from '../types/audio';

export interface DspParams {
  bands: number[]; // 10 bands (-12 to +12 dB)
  qValue: number;
  hpfEnabled: boolean;
  masterGainDb: number; // -60 to +6
  spatialWidthPct: number; // 0 to 100
  autoGainMakeup: boolean;
  bypassed: boolean;
}

class SonicDspEngine {
  private ctx: AudioContext | null = null;
  private inputNode: GainNode | null = null;
  private hpfNode: BiquadFilterNode | null = null;
  private eqNodes: BiquadFilterNode[] = [];
  private makeupGainNode: GainNode | null = null;
  private dryGainNode: GainNode | null = null;
  private wetGainNode: GainNode | null = null;
  private limiterNode: DynamicsCompressorNode | null = null;
  private masterGainNode: GainNode | null = null;
  private analyserNode: AnalyserNode | null = null;

  // Haas / Spatial widening nodes
  private splitterNode: ChannelSplitterNode | null = null;
  private mergerNode: ChannelMergerNode | null = null;
  private haasDelayNode: DelayNode | null = null;
  private haasMixNode: GainNode | null = null;

  private loopTimer: number | null = null;
  private activeTrack: DemoTrackId = 'deep-synth';
  private isPlaying = false;
  private stepIndex = 0;

  private initContext() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    this.ctx = ctx;

    this.inputNode = ctx.createGain();
    this.inputNode.gain.value = 0.8;

    this.hpfNode = ctx.createBiquadFilter();
    this.hpfNode.type = 'highpass';
    this.hpfNode.frequency.value = 80;
    this.hpfNode.Q.value = 0.707;

    this.eqNodes = FREQ_BANDS.map((band, idx) => {
      const filter = ctx.createBiquadFilter();
      if (idx === 0) filter.type = 'lowshelf';
      else if (idx === FREQ_BANDS.length - 1) filter.type = 'highshelf';
      else filter.type = 'peaking';
      filter.frequency.value = band.freqHz;
      filter.Q.value = 1.41;
      filter.gain.value = 0;
      return filter;
    });

    this.makeupGainNode = ctx.createGain();
    this.makeupGainNode.gain.value = 1.0;

    // Spatial Haas widening network
    this.splitterNode = ctx.createChannelSplitter(2);
    this.mergerNode = ctx.createChannelMerger(2);
    this.haasDelayNode = ctx.createDelay(0.05);
    this.haasDelayNode.delayTime.value = 0.012;
    this.haasMixNode = ctx.createGain();
    this.haasMixNode.gain.value = 0.35;

    this.dryGainNode = ctx.createGain();
    this.dryGainNode.gain.value = 0;

    this.wetGainNode = ctx.createGain();
    this.wetGainNode.gain.value = 1;

    this.limiterNode = ctx.createDynamicsCompressor();
    this.limiterNode.threshold.value = -1.0;
    this.limiterNode.knee.value = 2.0;
    this.limiterNode.ratio.value = 12.0;
    this.limiterNode.attack.value = 0.001;
    this.limiterNode.release.value = 0.08;

    this.masterGainNode = ctx.createGain();
    this.masterGainNode.gain.value = this.dbToLinear(-2.5);

    this.analyserNode = ctx.createAnalyser();
    this.analyserNode.fftSize = 256;
    this.analyserNode.smoothingTimeConstant = 0.78;

    // Dry bypass path
    this.inputNode.connect(this.dryGainNode);
    this.dryGainNode.connect(this.masterGainNode);

    // Wet DSP path
    this.inputNode.connect(this.hpfNode);
    let currentNode: AudioNode = this.hpfNode;
    for (const eq of this.eqNodes) {
      currentNode.connect(eq);
      currentNode = eq;
    }
    currentNode.connect(this.makeupGainNode);

    // Split for subtle Haas spatial delay on right channel
    this.makeupGainNode.connect(this.splitterNode);
    this.splitterNode.connect(this.mergerNode, 0, 0);
    this.splitterNode.connect(this.mergerNode, 1, 1);
    this.splitterNode.connect(this.haasDelayNode, 0);
    this.haasDelayNode.connect(this.haasMixNode);
    this.haasMixNode.connect(this.mergerNode, 0, 1);

    this.mergerNode.connect(this.wetGainNode);
    this.wetGainNode.connect(this.limiterNode);
    this.limiterNode.connect(this.masterGainNode);

    this.masterGainNode.connect(this.analyserNode);
    this.analyserNode.connect(ctx.destination);
  }

  private dbToLinear(db: number): number {
    if (db <= -59) return 0;
    return Math.pow(10, db / 20);
  }

  public updateParams(params: DspParams) {
    if (!this.ctx || !this.hpfNode || !this.makeupGainNode || !this.dryGainNode || !this.wetGainNode || !this.masterGainNode || !this.haasMixNode || !this.haasDelayNode) {
      return;
    }
    const now = this.ctx.currentTime;

    this.hpfNode.frequency.setTargetAtTime(params.hpfEnabled ? 80 : 12, now, 0.015);

    this.eqNodes.forEach((node, i) => {
      const gain = params.bands[i] ?? 0;
      node.gain.setTargetAtTime(gain, now, 0.015);
      if (node.type === 'peaking') {
        node.Q.setTargetAtTime(params.qValue, now, 0.015);
      }
    });

    // Auto-gain makeup compensates average EQ boost
    if (params.autoGainMakeup) {
      const avgBoost = params.bands.reduce((acc, g) => acc + g, 0) / params.bands.length;
      const compDb = Math.max(-6, Math.min(3, -avgBoost * 0.45));
      this.makeupGainNode.gain.setTargetAtTime(this.dbToLinear(compDb), now, 0.02);
    } else {
      this.makeupGainNode.gain.setTargetAtTime(1.0, now, 0.02);
    }

    const widthNorm = Math.max(0, Math.min(1, params.spatialWidthPct / 100));
    this.haasDelayNode.delayTime.setTargetAtTime(0.004 + widthNorm * 0.014, now, 0.02);
    this.haasMixNode.gain.setTargetAtTime(widthNorm * 0.35, now, 0.02);

    if (params.bypassed) {
      this.dryGainNode.gain.setTargetAtTime(1, now, 0.012);
      this.wetGainNode.gain.setTargetAtTime(0, now, 0.012);
    } else {
      this.dryGainNode.gain.setTargetAtTime(0, now, 0.012);
      this.wetGainNode.gain.setTargetAtTime(1, now, 0.012);
    }

    this.masterGainNode.gain.setTargetAtTime(this.dbToLinear(params.masterGainDb), now, 0.015);
  }

  public async startAudition(track: DemoTrackId, params: DspParams) {
    this.initContext();
    if (this.ctx && this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    this.activeTrack = track;
    this.updateParams(params);

    if (this.isPlaying) {
      return;
    }

    this.isPlaying = true;
    this.stepIndex = 0;
    this.triggerStep();
    this.loopTimer = window.setInterval(() => {
      if (this.isPlaying) {
        this.triggerStep();
      }
    }, 220);
  }

  public setTrack(track: DemoTrackId) {
    this.activeTrack = track;
    this.stepIndex = 0;
  }

  public stopAudition() {
    this.isPlaying = false;
    if (this.loopTimer !== null) {
      clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
  }

  public getPlayingState(): boolean {
    return this.isPlaying;
  }

  public getSpectrumData(barCount: number): { bars: number[]; peakDb: number; grDb: number } | null {
    if (!this.analyserNode || !this.isPlaying) return null;
    const freqData = new Uint8Array(this.analyserNode.frequencyBinCount);
    this.analyserNode.getByteFrequencyData(freqData);

    const bars: number[] = [];
    const binLen = freqData.length;
    for (let i = 0; i < barCount; i++) {
      // Logarithmic mapping across spectrum
      const startRatio = Math.pow(i / barCount, 1.55);
      const endRatio = Math.pow((i + 1) / barCount, 1.55);
      const startIdx = Math.min(binLen - 1, Math.floor(startRatio * binLen * 0.8));
      const endIdx = Math.min(binLen, Math.max(startIdx + 1, Math.floor(endRatio * binLen * 0.8)));

      let sum = 0;
      for (let b = startIdx; b < endIdx; b++) {
        sum += freqData[b];
      }
      const avg = sum / Math.max(1, endIdx - startIdx);
      bars.push(Math.max(12, Math.min(96, Math.round((avg / 255) * 100))));
    }

    const maxBin = Math.max(...freqData);
    const peakDb = maxBin > 0 ? Math.max(-24, Math.min(-0.1, (maxBin / 255) * 18 - 18.1)) : -24;
    const grDb = this.limiterNode ? Math.max(-6, Math.min(0, this.limiterNode.reduction)) : 0;
    return { bars, peakDb, grDb };
  }

  private triggerStep() {
    if (!this.ctx || !this.inputNode) return;
    const now = this.ctx.currentTime;
    const step = this.stepIndex % 16;
    this.stepIndex++;

    if (this.activeTrack === 'deep-synth') {
      // Sub-bass + arpeggio synth groove
      const bassNotes = [55, 55, 65.41, 55, 73.42, 55, 65.41, 49];
      if (step % 2 === 0) {
        const freq = bassNotes[(step / 2) % bassNotes.length];
        this.playTone(freq, 'sawtooth', now, 0.21, 0.28, 360);
        this.playTone(freq, 'sine', now, 0.22, 0.35, 180);
      }
      if (step % 4 === 0) {
        this.playNoiseBurst(now, 0.04, 7000, 0.08);
      } else if (step % 2 === 1) {
        this.playTone(bassNotes[step % bassNotes.length] * 4, 'triangle', now, 0.14, 0.12, 3200);
      }
    } else if (this.activeTrack === 'orchestral') {
      // Rich warm harmonic chord pad + plucked strings
      const chord = [130.81, 196.0, 261.63, 329.63, 392.0, 523.25];
      if (step % 8 === 0) {
        chord.forEach((f, idx) => {
          this.playTone(f, idx % 2 === 0 ? 'triangle' : 'sine', now, 1.65, 0.075, 2400);
        });
      }
      const melody = [523.25, 659.25, 783.99, 659.25, 587.33, 523.25, 493.88, 392.0];
      if (step % 2 === 0) {
        this.playTone(melody[(step / 2) % melody.length], 'triangle', now, 0.35, 0.14, 4200);
      }
    } else {
      // FPS Gunfire & Footsteps simulation: low kick/footstep thud + crisp mid/high transient
      if (step === 0 || step === 3 || step === 6 || step === 10 || step === 13) {
        // Tactile footstep crunch (2.5kHz-5kHz detail + 110Hz thump)
        this.playTone(105, 'sine', now, 0.09, 0.22, 220);
        this.playNoiseBurst(now, 0.055, 3200, 0.18);
      }
      if (step === 4 || step === 12) {
        // Distant transient snap
        this.playNoiseBurst(now, 0.11, 2400, 0.25);
        this.playTone(160, 'triangle', now, 0.08, 0.18, 900);
      }
    }
  }

  private playTone(
    freq: number,
    type: OscillatorType,
    startTime: number,
    duration: number,
    peakGain: number,
    cutoffHz: number,
  ) {
    if (!this.ctx || !this.inputNode) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const env = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz, startTime);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.exponentialRampToValueAtTime(peakGain, startTime + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.inputNode);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private playNoiseBurst(startTime: number, duration: number, centerHz: number, peakGain: number) {
    if (!this.ctx || !this.inputNode) return;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(centerHz, startTime);
    bp.Q.value = 1.6;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(peakGain, startTime);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    src.connect(bp);
    bp.connect(env);
    env.connect(this.inputNode);

    src.start(startTime);
    src.stop(startTime + duration + 0.01);
  }
}

export const dspEngine = new SonicDspEngine();
