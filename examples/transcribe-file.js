import "dotenv/config";
import { STTModule } from "../src/stt/stt-module.js";

const filePath = process.argv[2];
if (!filePath) {
  console.error("Usage: npm run transcribe:file -- ./meeting.wav");
  process.exitCode = 1;
} else {
  const provider = process.env.STT_PROVIDER || "deepgram";
  const stt = new STTModule({ provider, enableDiarization: true });
  const result = await stt.transcribeFile(filePath);

  if (result.status === "success") {
    console.log(`${provider} STT Sample Test — ready`);
    console.log(result.transcriptText);
    result.segments.forEach((segment) => {
      const speaker =
        segment.speakerId == null ? "" : `speaker ${segment.speakerId}: `;
      console.log(
        `[${segment.start.toFixed(2)}s - ${segment.end.toFixed(2)}s] ${speaker}${segment.text}`,
      );
    });
  } else {
    console.error("Transcription failed:", result.metadata.errorMessage);
    process.exitCode = 1;
  }
}
