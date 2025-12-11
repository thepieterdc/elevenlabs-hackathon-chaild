import { json, type LoaderFunctionArgs } from "@remix-run/node";
import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";

export async function loader({ request }: LoaderFunctionArgs) {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  const agentId = process.env.ELEVENLABS_AGENT_ID;

  if (!apiKey) {
    throw new Error("ELEVENLABS_API_KEY environment variable is required");
  }

  if (!agentId) {
    throw new Error("ELEVENLABS_AGENT_ID environment variable is required");
  }

  // Get age and mode from query parameters
  const url = new URL(request.url);
  const age = url.searchParams.get("age") || "4";
  const mode = url.searchParams.get("mode") || "sound";

  const client = new ElevenLabsClient({ apiKey });

  try {
    // Get signed URL for the agent
    const response = await client.conversationalAi.conversations.getSignedUrl({
      agentId,
      // Pass age and mode as metadata that the agent can use
      metadata: {
        childAge: age,
        quizMode: mode,
        difficulty: parseInt(age) <= 4 ? "simple" : parseInt(age) <= 6 ? "medium" : "complex"
      }
    });

    return json({ signedUrl: response.signedUrl });
  } catch (error) {
    console.error("Error creating conversation:", error);
    throw new Response("Failed to create conversation", { status: 500 });
  }
}
