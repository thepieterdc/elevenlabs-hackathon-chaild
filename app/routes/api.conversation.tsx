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

  const client = new ElevenLabsClient({ apiKey });

  try {
    // Get signed URL for the agent
    const response = await client.conversationalAi.conversations.getSignedUrl({
      agentId,
    });

    return json({ signedUrl: response.signedUrl });
  } catch (error) {
    console.error("Error creating conversation:", error);
    throw new Response("Failed to create conversation", { status: 500 });
  }
}
