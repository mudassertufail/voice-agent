import OpenAI, { toFile } from 'openai';

export class OpenAIAdapter {
  constructor({ apiKey, model = 'whisper-1', client }) {
    if (!apiKey && !client) throw new Error('Set OPENAI_API_KEY to use the OpenAI provider.');
    this.client = client ?? new OpenAI({ apiKey });
    this.model = model;
    this.provider = 'openai';
  }

  async transcribe({ buffer, filename, mimeType }) {
    const response = await this.client.audio.transcriptions.create({
      file: await toFile(buffer, filename, { type: mimeType }),
      model: this.model,
      response_format: 'verbose_json',
      timestamp_granularities: ['segment'],
    });

    return {
      provider: this.provider,
      model: this.model,
      text: response.text,
      // whisper-1 returns timestamps but does not provide speaker labels.
      segments: (response.segments ?? []).map((segment, index) => ({
        index,
        start: segment.start,
        end: segment.end,
        text: segment.text.trim(),
        speakerId: null,
      })),
    };
  }
}
