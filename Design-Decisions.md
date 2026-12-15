Design decisions

### One interface for different transcription services

Deepgram and OpenAI receive audio differently and return different JSON. The API routes should not need to know those details. This project puts a small adapter between the routes and each service. Think of an adapter as a translator: it turns the project's common request into the format a provider expects, then translates the provider's response back into the project's common format.

The shared operation is `transcribe()`. It receives audio and options, then returns:

```js
{
  provider: 'deepgram',
  model: 'nova-3',
  text: 'Recognized speech.',
  segments: [
    { index: 0, start: 0, end: 1.2, text: 'Recognized speech.', speakerId: 0 }
  ]
}
```

The route can use that result without knowing whether Deepgram or OpenAI produced it. `src/stt/create-adapter.js` reads `STT_PROVIDER` when the server starts and chooses the matching adapter. To switch between the providers already supported, update `.env` and restart the service.

### Adding another provider later

To add ElevenLabs, AWS Transcribe, or Alibaba Qwen, add a provider adapter that:

1. Accepts the common `transcribe()` input.
2. Sends the audio to that provider using its own SDK, authentication, and settings.
3. Converts its response into the shared `provider`, `model`, `text`, and `segments` result.
4. Registers a factory for the provider in `src/stt/create-adapter.js`.

After that, the routes can keep calling `transcribe()` the same way. They do not need separate Deepgram, OpenAI, or future-provider branches. Each provider may offer different features: if it does not return speaker labels, the adapter uses `speakerId: null`; segment timestamps are represented in seconds.

### Choosing memory or temporary disk storage

Multer receives one WAV or MP3 file from the `audio` upload field. For `/transcribe`, the file is held in memory, which keeps the short-file flow simple; the 25 MB limit bounds that memory use. For `/transcribe/chunked`, Multer writes the larger upload to a temporary file instead of loading the whole recording into memory.

### Preparing long recordings

FFmpeg decodes long audio, converts it to mono 16 kHz PCM WAV, and splits it into chunks. Using one predictable audio format makes the chunks easier to send to the selected provider. The service transcribes one chunk at a time, which avoids sending a burst of simultaneous requests.

Each chunk's timestamps start at zero. The service adds the amount of audio in the previous chunks to each segment's start and end time, so the final timestamps refer to the original recording. Temporary files are deleted after processing. A fixed chunk boundary can cut through a sentence, and diarization labels may restart between chunks because each chunk is a separate provider request.
