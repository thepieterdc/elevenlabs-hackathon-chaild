import { useConversation } from "@elevenlabs/react";
import { useCallback, useState } from "react";
import { 
  playAnimalSound, 
  getAnimalNames,
  playRandomAnimalSoundAsync,
  playAnimalSoundAsync,
  waitForAudioToFinish
} from "~/utils/soundEffects";

export default function Index() {
  const [started, setStarted] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [childAge, setChildAge] = useState(4);
  const [conversationVolume, setConversationVolume] = useState(1.0);

  const conversation = useConversation({
    volume: conversationVolume,
    clientTools: {
      playAnimalSound: async ({ animal, random }: { animal?: string; random?: boolean }) => {
        // Lower conversation volume to 0.1 while playing sound
        setConversationVolume(0.1);
        
        try {
          let audioElement: HTMLAudioElement | null = null;
          
          if (random || !animal) {
            audioElement = await playRandomAnimalSoundAsync(0.7);
            if (audioElement) {
              await waitForAudioToFinish(audioElement);
            } else {
              // If audio failed to play, wait a short moment before restoring volume
              await new Promise(resolve => setTimeout(resolve, 500));
            }
            setConversationVolume(1.0);
            return 'Playing a random animal sound!';
          } else {
            const animalLower = animal.toLowerCase();
            const availableAnimals = getAnimalNames();
            
            // Check if the animal is available
            if (availableAnimals.includes(animalLower)) {
              audioElement = await playAnimalSoundAsync(animalLower, 0.7);
              if (audioElement) {
                await waitForAudioToFinish(audioElement);
              } else {
                await new Promise(resolve => setTimeout(resolve, 500));
              }
              setConversationVolume(1.0);
              return `Playing ${animal} sound!`;
            } else {
              // If animal not found, play random as fallback
              audioElement = await playRandomAnimalSoundAsync(0.7);
              if (audioElement) {
                await waitForAudioToFinish(audioElement);
              } else {
                await new Promise(resolve => setTimeout(resolve, 500));
              }
              setConversationVolume(1.0);
              return `Animal "${animal}" not found. Playing a random animal sound instead!`;
            }
          }
        } catch (error) {
          console.error('Error playing animal sound:', error);
          // Ensure volume is restored even on error
          setConversationVolume(1.0);
          return 'Sorry, I had trouble playing the sound.';
        }
      },
    },
    onConnect: () => {
      console.log("Connected to ElevenLabs");
      setGameStarted(true);

      // Send age context to the agent
      setTimeout(() => {
        conversation.sendUserMessage(`Child's age is ${childAge} years old`);
      }, 500);
    },
    onDisconnect: () => {
      console.log("Disconnected");
      setGameStarted(false);
    },
    onError: (error) => console.error("Conversation error:", error),
    onMessage: (message) => console.log("Message:", message),
  });

  const startQuiz = useCallback(async () => {
    try {
      setStarted(true);

      // Get signed URL from our API with age parameter
      const response = await fetch(`/api/conversation?age=${childAge}`);
      const data = await response.json();

      if (data.signedUrl) {
        await conversation.startSession({
          signedUrl: data.signedUrl,
        });
      }
    } catch (error) {
      console.error("Failed to start quiz:", error);
      setStarted(false);
    }
  }, [conversation, childAge]);

  const stopQuiz = useCallback(async () => {
    await conversation.endSession();
    setStarted(false);
  }, [conversation]);

  const status = conversation.status;

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: "system-ui, -apple-system, sans-serif",
      padding: "20px"
    }}>
      <div style={{
        background: "white",
        borderRadius: "30px",
        padding: "60px 40px",
        maxWidth: "600px",
        width: "100%",
        textAlign: "center",
        boxShadow: "0 20px 60px rgba(0,0,0,0.3)"
      }}>
        <div style={{
          fontSize: "64px",
          marginBottom: "10px"
        }}>
          🐾
        </div>

        <h1 style={{
          fontSize: "48px",
          margin: "0 0 10px 0",
          color: "#667eea"
        }}>
          Animal Sounds Quiz
        </h1>

        <p style={{
          fontSize: "20px",
          color: "#666",
          marginBottom: "30px",
          lineHeight: "1.6"
        }}>
          {!started
            ? "Listen to animal sounds and guess who makes them!"
            : gameStarted
              ? "Listen carefully and say the animal's name!"
              : "Getting ready..."}
        </p>

        {!started ? (
          <>
            <div style={{
              background: "#f8f9ff",
              borderRadius: "20px",
              padding: "25px",
              marginBottom: "20px",
              fontSize: "16px",
              color: "#555"
            }}>
              <div style={{ fontWeight: "bold", marginBottom: "15px", color: "#667eea", fontSize: "18px" }}>
                Child's Age
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "20px", marginBottom: "10px" }}>
                <span style={{ fontSize: "36px", fontWeight: "bold", color: "#667eea", minWidth: "60px" }}>
                  {childAge}
                </span>
                <input
                  type="range"
                  min="3"
                  max="8"
                  value={childAge}
                  onChange={(e) => setChildAge(parseInt(e.target.value))}
                  style={{
                    flex: 1,
                    height: "8px",
                    borderRadius: "4px",
                    outline: "none",
                    background: `linear-gradient(to right, #667eea 0%, #667eea ${((childAge - 3) / 5) * 100}%, #ddd ${((childAge - 3) / 5) * 100}%, #ddd 100%)`,
                    cursor: "pointer",
                    accentColor: "#667eea"
                  }}
                />
                <span style={{ fontSize: "14px", color: "#999", minWidth: "80px" }}>
                  years old
                </span>
              </div>
              <div style={{ fontSize: "14px", color: "#999", textAlign: "center" }}>
                {childAge <= 4 ? "Simple animals & sounds" : childAge <= 6 ? "More variety & challenges" : "Complex animals & patterns"}
              </div>
            </div>

            <div style={{
              background: "#f8f9ff",
              borderRadius: "20px",
              padding: "20px",
              marginBottom: "30px",
              fontSize: "16px",
              color: "#555",
              textAlign: "left"
            }}>
              <div style={{ fontWeight: "bold", marginBottom: "10px", color: "#667eea" }}>
                How to play:
              </div>
              <div style={{ marginBottom: "8px" }}>🔊 Listen to the animal sound</div>
              <div style={{ marginBottom: "8px" }}>🗣️ Say what animal you think it is</div>
              <div style={{ marginBottom: "8px" }}>⭐ Get points for correct answers!</div>
            </div>

            <button
              onClick={startQuiz}
              style={{
                fontSize: "32px",
                padding: "20px 60px",
                background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
                color: "white",
                border: "none",
                borderRadius: "50px",
                cursor: "pointer",
                fontWeight: "bold",
                boxShadow: "0 10px 30px rgba(102, 126, 234, 0.4)",
                transition: "transform 0.2s"
              }}
              onMouseEnter={(e) => e.currentTarget.style.transform = "scale(1.05)"}
              onMouseLeave={(e) => e.currentTarget.style.transform = "scale(1)"}
            >
              Start Playing! 🎮
            </button>
          </>
        ) : (
          <div>
            <div style={{
              background: gameStarted ? "#e8f5e9" : "#fff3e0",
              borderRadius: "20px",
              padding: "30px",
              marginBottom: "30px",
              border: `3px solid ${gameStarted ? "#4caf50" : "#ff9800"}`
            }}>
              <div style={{
                fontSize: "48px",
                marginBottom: "15px"
              }}>
                {gameStarted ? "🎤" : "⏳"}
              </div>
              <div style={{
                fontSize: "24px",
                fontWeight: "bold",
                color: gameStarted ? "#2e7d32" : "#e65100"
              }}>
                {status === "connected" ? "Listening for your answer..." : "Connecting..."}
              </div>
            </div>

            <button
              onClick={stopQuiz}
              style={{
                fontSize: "24px",
                padding: "15px 40px",
                background: "#ff6b6b",
                color: "white",
                border: "none",
                borderRadius: "50px",
                cursor: "pointer",
                fontWeight: "bold",
                boxShadow: "0 10px 30px rgba(255, 107, 107, 0.4)"
              }}
            >
              End Game
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
