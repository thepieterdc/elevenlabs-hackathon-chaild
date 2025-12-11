import type { LoaderFunctionArgs } from "@remix-run/node";
import { getChildProfile } from "~/session.server";
import { synthesizeSpeech } from "~/services/tts.server";

export async function loader({ request }: LoaderFunctionArgs) {
  const profile = await getChildProfile(request);

  if (!profile) {
    return new Response("Unauthorized", { status: 401 });
  }

  const url = new URL(request.url);
  const text = url.searchParams.get("text");

  if (!text) {
    return new Response("Missing text parameter", { status: 400 });
  }

  try {
    const audioBuffer = await synthesizeSpeech(text, profile.ageRange);

    return new Response(audioBuffer as unknown as BodyInit, {
      headers: {
        "Content-Type": "audio/mpeg",
        "Content-Length": audioBuffer.length.toString(),
      },
    });
  } catch (error) {
    console.error("TTS error:", error);
    return new Response("Failed to generate audio", { status: 500 });
  }
}
