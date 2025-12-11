import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";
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
      modelId: "eleven_turbo_v2_5",
      voiceSettings: {
        stability: 0.5,
        similarityBoost: 0.75,
        style: 0.5,
        useSpeakerBoost: true,
      },
    });

    // Convert stream to buffer
    const chunks: Uint8Array[] = [];
    const reader = audioStream.getReader();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
    }

    // Combine all chunks into a single Buffer
    const totalLength = chunks.reduce((acc, chunk) => acc + chunk.length, 0);
    const result = new Uint8Array(totalLength);
    let offset = 0;
    for (const chunk of chunks) {
      result.set(chunk, offset);
      offset += chunk.length;
    }

    return Buffer.from(result);
  } catch (error) {
    console.error("Error synthesizing speech:", error);
    throw new Error("Failed to generate speech");
  }
}

export async function streamSpeech(
  text: string,
  ageRange: AgeRange
): Promise<ReadableStream<Uint8Array>> {
  const voiceId = VOICE_IDS[ageRange];

  const audioStream = await elevenlabs.textToSpeech.convert(voiceId, {
    text,
    modelId: "eleven_turbo_v2_5",
    voiceSettings: {
      stability: 0.5,
      similarityBoost: 0.75,
      style: 0.5,
      useSpeakerBoost: true,
    },
  });

  return audioStream;
}
