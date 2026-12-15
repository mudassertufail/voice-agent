import { DeepgramClient } from "@deepgram/sdk";

export class DeepgramAdapter {
  constructor({ apiKey, model = "nova-3", timeoutInSeconds = 1800, client }) {
    if (!apiKey && !client)
      throw new Error("Set DEEPGRAM_API_KEY to use the Deepgram provider.");
    this.client = client ?? new DeepgramClient({ apiKey, timeoutInSeconds });
    this.model = model;
    this.provider = "deepgram";
  }

  async transcribe({ buffer, enableDiarization = true }) {
    const response = await this.client.listen.v1.media.transcribeFile(buffer, {
      model: this.model,
      smart_format: true,
      punctuate: true,
      utterances: true,
      ...(enableDiarization ? { diarize_model: "latest" } : {}),
    });

    const channel = response.results?.channels?.[0];
    const alternative = channel?.alternatives?.[0];
    const utterances = response.results?.utterances ?? [];
    console.log("Deepgram channel:", JSON.stringify(channel, null, 2));
    let segments = utterances
      .map((utterance, index) => ({
        index,
        start: utterance.start ?? 0,
        end: utterance.end ?? utterance.start ?? 0,
        text: (utterance.transcript ?? "").trim(),
        speakerId: utterance.speaker ?? null,
      }))
      .filter((segment) => segment.text.length > 0);

    if (segments.length === 0 && alternative?.words?.length) {
      segments = alternative.words
        .map((word, index) => ({
          index,
          start: word.start ?? 0,
          end: word.end ?? word.start ?? 0,
          text: (word.punctuated_word ?? word.word ?? "").trim(),
          speakerId: word.speaker ?? null,
        }))
        .filter((segment) => segment.text.length > 0);
    }

    const text =
      alternative?.transcript?.trim() ||
      utterances
        .map((utterance) => utterance.transcript?.trim())
        .filter(Boolean)
        .join(" ") ||
      segments.map((segment) => segment.text).join(" ");

    return { provider: this.provider, model: this.model, text, segments };
  }
}
