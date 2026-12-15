import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { createSTTAdapter } from './create-adapter.js';

const audioTypesByExtension = {
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
};

export class STTModule {
  constructor({ provider = process.env.STT_PROVIDER || 'deepgram', enableDiarization = true } = {}) {
    this.adapter = createSTTAdapter(provider);
    this.enableDiarization = enableDiarization;
  }

  async transcribeFile(filePath) {
    try {
      const extension = path.extname(filePath).toLowerCase();
      const mimeType = audioTypesByExtension[extension];
      if (!mimeType) throw new Error('Only WAV and MP3 files are supported.');

      const result = await this.adapter.transcribe({
        buffer: await readFile(filePath),
        filename: path.basename(filePath),
        mimeType,
        enableDiarization: this.enableDiarization,
      });

      return {
        status: 'success',
        transcriptText: result.text,
        segments: result.segments,
        metadata: { provider: result.provider, model: result.model },
      };
    } catch (error) {
      return {
        status: 'error',
        transcriptText: '',
        segments: [],
        metadata: { errorMessage: error.message },
      };
    }
  }
}
