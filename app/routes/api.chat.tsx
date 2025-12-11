import { json } from "@remix-run/node";
import type { ActionFunctionArgs } from "@remix-run/node";
import { getChildProfile } from "~/session.server";
import { generateResponse } from "~/services/conversation.server";
import type { ConversationTurn, LearningMode } from "~/types";

export async function action({ request }: ActionFunctionArgs) {
  const profile = await getChildProfile(request);

  if (!profile) {
    return json({ error: "No profile found" }, { status: 401 });
  }

  const body = await request.json();
  const { message, mode, conversationHistory, imageContext, soundContext } = body as {
    message: string;
    mode: LearningMode;
    conversationHistory: ConversationTurn[];
    imageContext?: string;
    soundContext?: string;
  };

  if (!message || !mode) {
    return json({ error: "Missing required fields" }, { status: 400 });
  }

  // Add user message to history
  const updatedHistory: ConversationTurn[] = [
    ...conversationHistory,
    {
      role: "child",
      content: message,
      timestamp: Date.now(),
    },
  ];

  // Generate AI response
  const response = await generateResponse({
    profile,
    mode,
    conversationHistory: updatedHistory,
    imageContext,
    soundContext,
  });

  return json({
    response,
    conversationHistory: [
      ...updatedHistory,
      {
        role: "assistant",
        content: response,
        timestamp: Date.now(),
      },
    ],
  });
}
