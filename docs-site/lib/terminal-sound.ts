export class TerminalSound {
  private readonly context = new AudioContext();
  private source: AudioBufferSourceNode | null = null;

  resume() {
    void this.context.resume().catch(() => {});
  }

  playLine(durationMs: number, characters: number) {
    if (this.context.state !== "running" || !Number.isFinite(durationMs) || durationMs <= 0 || characters < 1) return;

    const sampleRate = this.context.sampleRate;
    const samples = Math.ceil(durationMs * sampleRate / 1000);
    const buffer = this.context.createBuffer(1, samples, sampleRate);
    const output = buffer.getChannelData(0);
    const stepMs = durationMs / characters;
    // Keep fast lines from turning into a continuous buzz. Clicks still land on typing steps.
    const stepStride = Math.ceil(42 / stepMs);
    const clickLength = Math.round(sampleRate * .025);

    for (let step = 1; step <= characters; step += stepStride) {
      const start = Math.round(step * stepMs * sampleRate / 1000);
      const pitch = 420 + Math.random() * 260;
      const gain = .11 + Math.random() * .045;
      let dampedNoise = 0;
      for (let sample = 0; sample < Math.min(clickLength, samples - start); sample++) {
        const time = sample / sampleRate;
        const noise = Math.random() * 2 - 1;
        dampedNoise = dampedNoise * .62 + noise * .38;
        const tap = (noise - dampedNoise) * Math.exp(-time * 500);
        const body = (dampedNoise + .36 * Math.sin(2 * Math.PI * pitch * time)) * Math.exp(-time * 210);
        output[start + sample] = gain * (tap + body);
      }
    }

    this.play(buffer);
  }

  playSuccess() {
    if (this.context.state !== "running") return;

    const sampleRate = this.context.sampleRate;
    const noteLength = Math.round(sampleRate * .23);
    const secondNoteStart = Math.round(sampleRate * .075);
    const buffer = this.context.createBuffer(1, noteLength + secondNoteStart, sampleRate);
    const output = buffer.getChannelData(0);

    for (const [frequency, offset] of [[523.25, 0], [659.25, secondNoteStart]]) {
      for (let sample = 0; sample < noteLength; sample++) {
        const time = sample / sampleRate;
        const angle = 2 * Math.PI * frequency * time;
        const envelope = Math.min(1, time / .012) * Math.exp(-time * 13) * (1 - sample / noteLength);
        output[offset + sample] += .075 * envelope * (Math.sin(angle) + .16 * Math.sin(2 * angle));
      }
    }

    this.play(buffer);
  }

  private play(buffer: AudioBuffer) {
    this.stop();
    const source = this.context.createBufferSource();
    this.source = source;
    source.buffer = buffer;
    source.connect(this.context.destination);
    source.onended = () => {
      if (this.source === source) this.source = null;
      source.disconnect();
    };
    source.start();
  }

  stop() {
    const source = this.source;
    if (!source) return;
    this.source = null;
    source.onended = null;
    source.stop();
    source.disconnect();
  }

  dispose() {
    this.stop();
    void this.context.close().catch(() => {});
  }
}
