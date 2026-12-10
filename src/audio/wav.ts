/**
 * Pure TypeScript 16 kHz mono 16-bit PCM WAV encoder & decoder.
 * Produces compact (~32 KB/sec) standard RIFF WAVE buffers that play natively
 * in <audio> on iOS Safari / WKWebView, Android Chrome, GrapheneOS Vanadium,
 * Firefox, and desktop browsers with zero codec mismatch.
 */

export const RECORDING_SAMPLE_RATE = 16000;

/**
 * Resamples mono Float32 PCM from srcRate to dstRate using linear interpolation
 * with a pre-boxcar average when downsampling to prevent aliasing.
 */
export function resampleMono(
  input: Float32Array,
  srcRate: number,
  dstRate: number
): Float32Array {
  if (input.length === 0 || srcRate <= 0 || dstRate <= 0) {
    return new Float32Array(0);
  }
  if (Math.abs(srcRate - dstRate) < 1) {
    return new Float32Array(input);
  }

  const ratio = srcRate / dstRate;
  const outLength = Math.max(1, Math.floor(input.length / ratio));
  const out = new Float32Array(outLength);

  if (ratio > 1.5) {
    const windowRadius = Math.max(1, Math.floor(ratio * 0.5));
    for (let i = 0; i < outLength; i++) {
      const center = i * ratio;
      const start = Math.max(0, Math.floor(center - windowRadius));
      const end = Math.min(input.length - 1, Math.ceil(center + windowRadius));
      let acc = 0;
      let count = 0;
      for (let j = start; j <= end; j++) {
        acc += input[j];
        count++;
      }
      out[i] = count > 0 ? acc / count : 0;
    }
  } else {
    for (let i = 0; i < outLength; i++) {
      const pos = i * ratio;
      const idx = Math.floor(pos);
      const frac = pos - idx;
      const a = input[Math.min(idx, input.length - 1)];
      const b = input[Math.min(idx + 1, input.length - 1)];
      out[i] = a + frac * (b - a);
    }
  }

  return out;
}

export function encodeWavPcm16(samples: Float32Array, sampleRate: number): ArrayBuffer {
  const numChannels = 1;
  const bitsPerSample = 16;
  const bytesPerSample = bitsPerSample / 8;
  const blockAlign = numChannels * bytesPerSample;
  const byteRate = sampleRate * blockAlign;
  const dataSize = samples.length * bytesPerSample;

  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  };

  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, Math.round(sampleRate), true);
  view.setUint32(28, Math.round(byteRate), true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeAscii(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    const int16 = clamped < 0 ? Math.round(clamped * 32768) : Math.round(clamped * 32767);
    view.setInt16(offset, int16, true);
    offset += 2;
  }

  return buffer;
}

export function decodeWavPcm16(buffer: ArrayBuffer): { samples: Float32Array; sampleRate: number } {
  if (buffer.byteLength < 44) {
    throw new Error('Invalid WAV buffer: shorter than 44-byte header');
  }
  const view = new DataView(buffer);
  const riff = String.fromCharCode(
    view.getUint8(0),
    view.getUint8(1),
    view.getUint8(2),
    view.getUint8(3)
  );
  const wave = String.fromCharCode(
    view.getUint8(8),
    view.getUint8(9),
    view.getUint8(10),
    view.getUint8(11)
  );
  if (riff !== 'RIFF' || wave !== 'WAVE') {
    throw new Error('Invalid WAV buffer: missing RIFF/WAVE header');
  }

  const sampleRate = view.getUint32(24, true);
  const dataSize = Math.min(view.getUint32(40, true), buffer.byteLength - 44);
  const sampleCount = Math.floor(dataSize / 2);
  const samples = new Float32Array(sampleCount);

  let offset = 44;
  for (let i = 0; i < sampleCount; i++) {
    samples[i] = view.getInt16(offset, true) / 32768;
    offset += 2;
  }

  return { samples, sampleRate };
}

export function concatFloat32Chunks(chunks: Float32Array[]): Float32Array {
  let total = 0;
  for (const c of chunks) total += c.length;
  const out = new Float32Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}
