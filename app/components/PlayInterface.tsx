import { useState, useEffect, useRef } from "react";
import type { ChildProfile, ConversationTurn, LearningMode } from "~/types";
import { LEARNING_MODES } from "~/types";

interface PlayInterfaceProps {
  profile: ChildProfile;
  initialMode: LearningMode;
  initialImage: { url: string; description: string; category: string } | null;
  greeting: string;
}

export default function PlayInterface({
  profile,
  initialMode,
  initialImage,
  greeting,
}: PlayInterfaceProps) {
  const [currentMode, setCurrentMode] = useState<LearningMode>(initialMode);
  const [conversationHistory, setConversationHistory] = useState<ConversationTurn[]>([]);
  const [currentMessage, setCurrentMessage] = useState<string>(greeting);
  const [userInput, setUserInput] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentImage, setCurrentImage] = useState(initialImage);
  const [sessionTime, setSessionTime] = useState(0);
  const [isSessionActive, setIsSessionActive] = useState(true);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const sessionStartTime = useRef(Date.now());

  // Session timer
  useEffect(() => {
    const timer = setInterval(() => {
      const elapsed = Math.floor((Date.now() - sessionStartTime.current) / 1000);
      setSessionTime(elapsed);

      const sessionLengthSeconds = profile.sessionLength * 60;

      // 2-minute warning
      if (elapsed === sessionLengthSeconds - 120 && isSessionActive) {
        const warningMessage = "We have 2 more minutes together!";
        speakMessage(warningMessage);
        setConversationHistory(prev => [
          ...prev,
          { role: "assistant", content: warningMessage, timestamp: Date.now() },
        ]);
      }

      // End session
      if (elapsed >= sessionLengthSeconds && isSessionActive) {
        endSession();
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [profile.sessionLength, isSessionActive]);

  const endSession = () => {
    setIsSessionActive(false);
    const goodbyeMessage = profile.ageRange === "3-5"
      ? "Great job today! Time to go. Bye bye!"
      : profile.ageRange === "6-8"
      ? "You did amazing! See you next time!"
      : "Excellent exploring today! Looking forward to our next adventure!";

    setCurrentMessage(goodbyeMessage);
    speakMessage(goodbyeMessage);
  };

  const speakMessage = async (message: string) => {
    try {
      const url = `/api/tts?text=${encodeURIComponent(message)}`;

      if (audioRef.current) {
        audioRef.current.pause();
      }

      const audio = new Audio(url);
      audioRef.current = audio;

      audio.play().catch(err => {
        console.error("Audio playback error:", err);
      });
    } catch (error) {
      console.error("TTS error:", error);
    }
  };

  const handleSendMessage = async () => {
    if (!userInput.trim() || isProcessing || !isSessionActive) return;

    setIsProcessing(true);
    const message = userInput.trim();
    setUserInput("");

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          mode: currentMode,
          conversationHistory,
          imageContext: currentImage
            ? `The child is looking at an image of ${currentImage.description}`
            : undefined,
        }),
      });

      const data = await response.json();

      if (data.response) {
        setCurrentMessage(data.response);
        setConversationHistory(data.conversationHistory);
        speakMessage(data.response);
      }
    } catch (error) {
      console.error("Error sending message:", error);
      setCurrentMessage("Oops! I had a little trouble. Can you try again?");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const switchMode = async (newMode: LearningMode) => {
    if (newMode === currentMode || !isSessionActive) return;

    setCurrentMode(newMode);
    setConversationHistory([]);

    // Load new content if needed
    if (newMode === "image-explorer" || newMode === "partial-reveal") {
      try {
        const response = await fetch(`/api/media?type=image&ageRange=${profile.ageRange}`);
        const imageData = await response.json();
        setCurrentImage(imageData);
      } catch (error) {
        console.error("Error loading image:", error);
      }
    }

    const modeGreeting =
      newMode === "sound-explorer"
        ? "Let's play with sounds!"
        : newMode === "image-explorer"
        ? "Let's explore pictures together!"
        : newMode === "partial-reveal"
        ? "Let's solve an image mystery!"
        : "Let's practice asking great questions!";

    setCurrentMessage(modeGreeting);
    speakMessage(modeGreeting);
  };

  const getNewImage = async () => {
    if (!isSessionActive) return;

    try {
      const response = await fetch(`/api/media?type=image&ageRange=${profile.ageRange}`);
      const imageData = await response.json();
      setCurrentImage(imageData);

      const message = "Here's something new to explore!";
      setCurrentMessage(message);
      speakMessage(message);
      setConversationHistory([]);
    } catch (error) {
      console.error("Error loading new image:", error);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const timeRemaining = (profile.sessionLength * 60) - sessionTime;

  return (
    <div className="container">
      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
          <h2>chAIld</h2>
          <div style={{ fontSize: "1.1rem", color: timeRemaining < 120 ? "#c33" : "#666" }}>
            ⏱ {formatTime(timeRemaining)}
          </div>
        </div>

        {/* Mode Selector */}
        <div style={{ marginBottom: "1.5rem" }}>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            {profile.selectedModes.map((mode) => {
              const modeInfo = LEARNING_MODES.find((m) => m.value === mode);
              return (
                <button
                  key={mode}
                  onClick={() => switchMode(mode)}
                  className={currentMode === mode ? "button" : "button-secondary"}
                  style={{ padding: "0.5rem 1rem", fontSize: "0.9rem", minHeight: "auto" }}
                  disabled={!isSessionActive}
                >
                  {modeInfo?.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Avatar and Message */}
        <div className="voice-interface">
          <div className={`avatar ${isProcessing ? "listening" : ""}`}>
            🤖
          </div>

          <div className="message-bubble">
            {currentMessage}
          </div>
        </div>

        {/* Image Display for Image-based Modes */}
        {currentImage && (currentMode === "image-explorer" || currentMode === "partial-reveal") && (
          <div className="image-container">
            <img
              src={currentImage.url}
              alt={currentImage.description}
              style={{
                filter: currentMode === "partial-reveal" ? "blur(10px)" : "none",
              }}
            />
          </div>
        )}

        {/* Input Controls */}
        {isSessionActive && (
          <>
            <div style={{ marginTop: "2rem" }}>
              <textarea
                className="input"
                placeholder="Type your answer or question here..."
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                onKeyPress={handleKeyPress}
                rows={3}
                disabled={isProcessing}
                style={{ resize: "vertical", minHeight: "80px" }}
              />
            </div>

            <div className="controls">
              <button
                onClick={handleSendMessage}
                className="button"
                disabled={isProcessing || !userInput.trim()}
              >
                {isProcessing ? "Thinking..." : "Send"}
              </button>

              {(currentMode === "image-explorer" || currentMode === "partial-reveal") && (
                <button
                  onClick={getNewImage}
                  className="button-secondary"
                  disabled={isProcessing}
                >
                  New Image
                </button>
              )}
            </div>
          </>
        )}

        {!isSessionActive && (
          <div style={{ textAlign: "center", marginTop: "2rem" }}>
            <a href="/setup" className="button">
              Start New Session
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
