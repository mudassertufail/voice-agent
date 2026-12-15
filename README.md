# Provider-neutral speech-to-text API

Node.js transcription API with interchangeable Deepgram and OpenAI providers. Set `STT_PROVIDER` to select a provider; both endpoints return one normalized response shape with transcript text, timestamped segments, and optional speaker IDs.

## Requirements and setup

- Node.js 20 or newer
- FFmpeg on `PATH` for `/transcribe/chunked`
- An API key for the selected provider

```bash
npm install
cp .env.example .env
```

Set `STT_PROVIDER` and the matching API key in `.env`, then run:

```bash
npm start
```

By default, the service listens at `http://localhost:3000`.

## Choose a provider

Deepgram is the default:

```dotenv
STT_PROVIDER=deepgram
DEEPGRAM_API_KEY=your_deepgram_api_key
DEEPGRAM_MODEL=nova-3
DEEPGRAM_TIMEOUT_SECONDS=1800
```

To use OpenAI instead:

```dotenv
STT_PROVIDER=openai
OPENAI_API_KEY=your_openai_api_key
OPENAI_STT_MODEL=whisper-1
```

Provider-specific code lives in `src/stt/adapters/`. Both adapters implement `transcribe({ buffer, filename, mimeType, enableDiarization })` and return `{ provider, model, text, segments }`. To add a provider, implement this contract and register a factory with `registerSTTAdapter()` in `src/stt/create-adapter.js`.

There is also an `STTModule` wrapper for scripts, using the same options as the sample pattern:

```js
import 'dotenv/config';
import { STTModule } from './src/stt/stt-module.js';

const stt = new STTModule({ provider: 'deepgram', enableDiarization: true });
const result = await stt.transcribeFile('./meeting.wav');
if (result.status === 'success') {
  console.log(result.transcriptText);
  result.segments.forEach((segment) => console.log(segment.speakerId, segment.text));
} else {
  console.error('Transcription failed:', result.metadata.errorMessage);
}
```

Run the included file example after setting the provider and key in `.env`:

```bash
npm run transcribe:file -- ./meeting.wav
```

## API

Both endpoints accept a WAV or MP3 file in the multipart form field named `audio`. You can disable diarization for a request by adding the form field `enableDiarization=false`.

### Transcribe one file

`POST /transcribe` sends the uploaded file directly to the selected provider. The upload limit is 25 MB.

```bash
curl -F 'audio=@meeting.wav' http://localhost:3000/transcribe
```

### Chunk and transcribe a long recording

`POST /transcribe/chunked` uses FFmpeg to convert the recording to mono 16 kHz PCM WAV chunks, transcribes them sequentially, and offsets timestamps into the original recording timeline.

```bash
curl -F 'audio=@long-meeting.mp3' http://localhost:3000/transcribe/chunked
```

The chunked endpoint writes the original upload to a temporary file and supports 500 MB by default. Configure `MAX_CHUNKED_UPLOAD_BYTES` to change the limit. Chunks are 10 minutes by default; change `TRANSCRIPTION_CHUNK_SECONDS` to adjust the duration. Temporary audio files are removed after processing.

### Response format

Both routes return:

```json
{
  "provider": "deepgram",
  "model": "nova-3",
  "text": "Hello, this is the recognized speech.",
  "segments": [
    { "index": 0, "start": 0, "end": 2.1, "text": "Hello, this is the recognized speech.", "speakerId": 0 }
  ]
}
```

`speakerId` is `null` when the selected provider does not return speaker labels. OpenAI Whisper returns segments without diarization; Deepgram can return speaker labels when diarization is enabled. In chunked transcription, speaker labels may restart at each chunk. `GET /health` returns `{ "status": "ok" }`.

## Notes

- Keep API keys in `.env`; `.gitignore` excludes that file.
- Requests are sent to the selected provider and may incur usage charges.
- `/transcribe` buffers uploads in memory. `/transcribe/chunked` uses temporary disk storage and FFmpeg. Add authentication, request/concurrency limits, and a background queue before exposing this example to production traffic.
- Chunks split at fixed boundaries and can cut through a sentence. Silence-aware splitting or overlap handling can improve boundary quality.
- Deepgram diarization uses utterances and speaker labels. See the [Deepgram prerecorded file SDK docs](https://github.com/deepgram/deepgram-js-sdk) and [diarization guide](https://developers.deepgram.com/docs/diarization).
- The OpenAI adapter defaults to `whisper-1`; OpenAI lists this model for shutdown on February 26, 2027. Select Deepgram by default or set `OPENAI_STT_MODEL` to an available model before that date.
