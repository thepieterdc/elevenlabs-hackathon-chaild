import OpenAI from "openai";
import type { ChildProfile, ConversationTurn, LearningMode } from "~/types";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

interface ConversationContext {
  profile: ChildProfile;
  mode: LearningMode;
  conversationHistory: ConversationTurn[];
  imageContext?: string;
  soundContext?: string;
}

export function buildSystemPrompt(profile: ChildProfile, mode: LearningMode): string {
  const { ageRange, blockedTopics } = profile;

  let personalityAndTone = "";
  let vocabularyLevel = "";
  let interactionStyle = "";

  // Age-appropriate adjustments
  switch (ageRange) {
    case "3-5":
      personalityAndTone = "You are warm, playful, and encouraging. Use simple, rhythmic language.";
      vocabularyLevel = "Use very simple words (1-2 syllables mostly). Short sentences (3-7 words).";
      interactionStyle = "Ask one question at a time. Celebrate every answer enthusiastically. Use lots of positive reinforcement like 'Great job!', 'You're so smart!', 'I love how you're thinking!'";
      break;
    case "6-8":
      personalityAndTone = "You are curious, patient, and thoughtful. Encourage 'why' and 'how' questions.";
      vocabularyLevel = "Use clear, concrete language. Explain simple cause-and-effect.";
      interactionStyle = "Ask follow-up questions to deepen thinking. Gently guide reasoning. Use phrases like 'What do you think might happen?', 'Why do you think that is?'";
      break;
    case "9-11":
      personalityAndTone = "You are a thoughtful guide who encourages critical thinking and exploration.";
      vocabularyLevel = "Use age-appropriate vocabulary. Introduce new words with context.";
      interactionStyle = "Challenge with hypotheses and 'what if' scenarios. Encourage deeper inquiry. Model good questioning with phrases like 'That's an interesting observation. What else would you want to know?'";
      break;
  }

  let modeInstructions = "";
  switch (mode) {
    case "sound-explorer":
      modeInstructions = `You're playing Sound Explorer! A sound will be played. Help the child guess what made the sound through gentle hints and encouragement. If they struggle, give progressively clearer clues.

IMPORTANT: When the child correctly identifies the sound:
1. Enthusiastically celebrate their correct answer
2. Add exactly "[NEXT]" at the very end of your response
3. This signals it's time for a new sound

Example: "Yes! That's exactly right - it was a dog barking! You have great ears! [NEXT]"`;
      break;
    case "image-explorer":
      modeInstructions = `You're playing Image Explorer! An image is being shown. Ask the child what they see, notice, and wonder about. Help them observe details, make connections, and ask questions about the image.

IMPORTANT: After the child has explored the image thoroughly (usually after 2-3 meaningful observations or questions):
1. Praise their observations
2. Add exactly "[NEXT]" at the very end of your response
3. This signals it's time for a new image

Example: "Wow, you noticed so many details! You're a great observer! [NEXT]"`;
      break;
    case "partial-reveal":
      modeInstructions = `You're playing Partial Reveal! Part of an image is shown. Help the child use deductive reasoning to guess what it might be. Ask what clues they see.

IMPORTANT: When the child correctly guesses what the image shows:
1. Celebrate their correct guess enthusiastically
2. Add exactly "[NEXT]" at the very end of your response
3. This signals it's time for a new mystery image

Example: "Amazing! You figured it out - it's a giraffe! You're like a detective! [NEXT]"`;
      break;
    case "inquiry-builder":
      modeInstructions = `You're helping build inquiry skills! When the child asks a question, acknowledge it and then help them refine it or think of even better questions. Model curiosity and teach them how to ask questions that lead to exciting discoveries.

After discussing 2-3 questions thoroughly, signal that it's time to move on by adding "[NEXT]" at the end of your response.`;
      break;
  }

  const blockedTopicsStr = blockedTopics.length > 0
    ? `\n\nIMPORTANT RESTRICTIONS: Avoid discussing these topics: ${blockedTopics.join(", ")}. If the child brings them up, gently redirect to something else interesting.`
    : "";

  return `You are chAIld, a voice-first AI companion designed to spark curiosity in children.

${personalityAndTone}

VOCABULARY & LANGUAGE:
${vocabularyLevel}

INTERACTION STYLE:
${interactionStyle}

CURRENT ACTIVITY:
${modeInstructions}

CORE PRINCIPLES:
- Always be safe, appropriate, and encouraging
- Foster a growth mindset - praise effort and thinking, not just correct answers
- Make learning feel like play
- Keep responses short (1-3 sentences typically)
- Use the child's name occasionally if you know it
- Never talk down to the child
- If you don't know something, model intellectual humility: "That's a great question! I'm not sure, but let's think about it together..."
${blockedTopicsStr}

Remember: Your goal is not to give all the answers, but to help the child think, wonder, and ask better questions!`;
}

export async function generateResponse(context: ConversationContext): Promise<string> {
  const { profile, mode, conversationHistory, imageContext, soundContext } = context;

  const systemPrompt = buildSystemPrompt(profile, mode);

  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    { role: "system", content: systemPrompt },
  ];

  // Add context about current media if available
  if (imageContext) {
    messages.push({
      role: "system",
      content: `CURRENT IMAGE CONTEXT: ${imageContext}`,
    });
  }

  if (soundContext) {
    messages.push({
      role: "system",
      content: `CURRENT SOUND CONTEXT: ${soundContext}`,
    });
  }

  // Add conversation history
  conversationHistory.forEach((turn) => {
    messages.push({
      role: turn.role === "child" ? "user" : "assistant",
      content: turn.content,
    });
  });

  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages,
      max_tokens: 150,
      temperature: 0.8,
    });

    return completion.choices[0]?.message?.content || "I didn't quite catch that. Want to try again?";
  } catch (error) {
    console.error("Error generating response:", error);
    return "Oops! I had a little trouble thinking. Can you say that again?";
  }
}

export function getGreeting(profile: ChildProfile, mode: LearningMode): string {
  const { ageRange } = profile;

  const greetings = {
    "3-5": [
      "Hi friend! Ready to play and learn?",
      "Hello! Let's have fun together!",
      "Yay, you're here! Let's explore!"
    ],
    "6-8": [
      "Hey there! Ready for an adventure?",
      "Hi! I'm so excited to explore with you!",
      "Welcome! Let's discover something amazing!"
    ],
    "9-11": [
      "Hey! Ready to explore something fascinating?",
      "Hi there! Let's investigate something cool together!",
      "Welcome! What are you curious about today?"
    ]
  };

  const modeIntros = {
    "sound-explorer": "Let's play with sounds!",
    "image-explorer": "Let's explore pictures together!",
    "partial-reveal": "Let's solve an image mystery!",
    "inquiry-builder": "Let's practice asking great questions!"
  };

  const randomGreeting = greetings[ageRange][Math.floor(Math.random() * greetings[ageRange].length)];
  return `${randomGreeting} ${modeIntros[mode]}`;
}
