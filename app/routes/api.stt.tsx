import type { ActionFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { transcribeAudio } from "~/services/tts.server";
import { getChildProfile } from "~/session.server";

export async function action({ request }: ActionFunctionArgs) {
  // Verify user has a valid profile/session
  const profile = await getChildProfile(request);
  if (!profile) {
    return json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Get the audio data from the request
    const formData = await request.formData();
    const audioFile = formData.get("audio");

    if (!audioFile || !(audioFile instanceof File)) {
      console.error("No audio file provided or invalid file type");
      return json({ error: "No audio file provided" }, { status: 400 });
    }

    console.log("Received audio file:", audioFile.name, audioFile.type, audioFile.size, "bytes");

    // Check if audio is too small (likely silence or error)
    if (audioFile.size < 100) {
      console.error("Audio file too small:", audioFile.size, "bytes");
      return json({ error: "Audio recording too short or empty" }, { status: 400 });
    }

    // Convert File to Buffer
    const arrayBuffer = await audioFile.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    console.log("Buffer size:", buffer.length, "bytes");
    console.log("First 20 bytes:", buffer.slice(0, 20).toString('hex'));

    // Transcribe the audio
    const transcription = await transcribeAudio(buffer);

    console.log("Transcription result:", transcription);

    if (!transcription || transcription.trim() === "") {
      return json({ error: "No speech detected in audio" }, { status: 400 });
    }

    return json({ text: transcription });
  } catch (error) {
    console.error("Error in STT endpoint:", error);
    if (error instanceof Error) {
      console.error("Error message:", error.message);
      console.error("Error stack:", error.stack);
    }
    return json(
      { error: "Failed to transcribe audio", details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
