import { ElevenLabsClient } from "@elevenlabs/client";
import type { AgeRange } from "~/types";

const elevenlabs = new ElevenLabsClient({
  apiKey: process.env.ELEVENLABS_API_KEY,
});

// Voice IDs for different age ranges (use expressive, child-friendly voices)
const VOICE_IDS = {
  "3-5": "EXAVITQu4vr4xnSDxMaL", // Sarah - warm, friendly
  "6-8": "pNInz6obpgDQGcFmaJgB", // Adam - clear, engaging
  "9-11": "ThT5KcBeYPX3keUQqHPh", // Emily - thoughtful, expressive
};

export async function synthesizeSpeech(
  text: string,
  ageRange: AgeRange
): Promise<Buffer> {
  try {
    const voiceId = VOICE_IDS[ageRange];

    const audioStream = await elevenlabs.textToSpeech.convert(voiceId, {
      text,
      model_id: "eleven_turbo_v2_5",
      voice_settings: {
        stability: 0.5,
        similarity_boost: 0.75,
        style: 0.5,
        use_speaker_boost: true,
      },
    });

    // Convert stream to buffer
    const chunks: Buffer[] = [];
    for await (const chunk of audioStream) {
      chunks.push(Buffer.from(chunk));
    }

    return Buffer.concat(chunks);
  } catch (error) {
    console.error("Error synthesizing speech:", error);
    throw new Error("Failed to generate speech");
  }
}

export async function streamSpeech(
  text: string,
  ageRange: AgeRange
): Promise<ReadableStream> {
  const voiceId = VOICE_IDS[ageRange];

  const audioStream = await elevenlabs.textToSpeech.convert(voiceId, {
    text,
    model_id: "eleven_turbo_v2_5",
    voice_settings: {
      stability: 0.5,
      similarity_boost: 0.75,
      style: 0.5,
      use_speaker_boost: true,
    },
  });

  // Convert async iterable to ReadableStream
  return new ReadableStream({
    async start(controller) {
      try {
        for await (const chunk of audioStream) {
          controller.enqueue(chunk);
        }
        controller.close();
      } catch (error) {
        controller.error(error);
      }
    },
  });
}
