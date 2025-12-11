export type AgeRange = "3-5" | "6-8" | "9-11";

export type LearningMode = "sound-explorer" | "image-explorer" | "partial-reveal" | "inquiry-builder";

export interface ChildProfile {
  age: number;
  ageRange: AgeRange;
  sessionLength: number; // in minutes
  blockedTopics: string[];
  selectedModes: LearningMode[];
}

export interface ConversationTurn {
  role: "child" | "assistant";
  content: string;
  timestamp: number;
}

export interface LearningSession {
  profile: ChildProfile;
  currentMode: LearningMode;
  conversationHistory: ConversationTurn[];
  startTime: number;
  imageUrl?: string;
  soundUrl?: string;
}

export const AGE_RANGES: { value: AgeRange; label: string; description: string }[] = [
  {
    value: "3-5",
    label: "Ages 3-5",
    description: "Simple language, naming, mimicry, short turns"
  },
  {
    value: "6-8",
    label: "Ages 6-8",
    description: "Explaining 'why' and 'how', simple reasoning"
  },
  {
    value: "9-11",
    label: "Ages 9-11",
    description: "Critical thinking, hypotheses, exploration"
  }
];

export const LEARNING_MODES: { value: LearningMode; label: string; description: string; ageRange: AgeRange[] }[] = [
  {
    value: "sound-explorer",
    label: "Sound Explorer",
    description: "Guess animal or environmental sounds",
    ageRange: ["3-5", "6-8"]
  },
  {
    value: "image-explorer",
    label: "Image Explorer",
    description: "Recognize objects, animals, shapes",
    ageRange: ["3-5", "6-8", "9-11"]
  },
  {
    value: "partial-reveal",
    label: "Partial Reveal",
    description: "Deductive reasoning based on partial images",
    ageRange: ["6-8", "9-11"]
  },
  {
    value: "inquiry-builder",
    label: "Inquiry Builder",
    description: "Learn to refine and ask better questions",
    ageRange: ["6-8", "9-11"]
  }
];
