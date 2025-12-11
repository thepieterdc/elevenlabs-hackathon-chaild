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

export async function transcribeAudio(audioBuffer: Buffer): Promise<string> {
  try {
    console.log("Starting transcription, buffer size:", audioBuffer.length);

    const result = await elevenlabs.speechToText.convert({
      file: audioBuffer,
      modelId: "scribe_v2",
      languageCode: "en", // Specify English for better accuracy
    });

    console.log("STT result:", JSON.stringify(result, null, 2));

    // Handle different response types
    if ('text' in result) {
      return result.text;
    } else if ('channels' in result && Array.isArray(result.channels)) {
      // Multichannel response - combine all channels
      return result.channels.map(channel => channel.text).join(' ');
    }

    throw new Error("Unexpected response format from STT");
  } catch (error) {
    console.error("Error transcribing audio - Full error:", error);
    if (error instanceof Error) {
      console.error("Error name:", error.name);
      console.error("Error message:", error.message);
      console.error("Error stack:", error.stack);
    }

    // Try to extract more details from the error
    const errorDetails = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to transcribe audio: ${errorDetails}`);
  }
}
