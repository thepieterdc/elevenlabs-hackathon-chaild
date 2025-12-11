import { useConversation } from "@elevenlabs/react";
import { useCallback, useState } from "react";

export default function Index() {
  const [started, setStarted] = useState(false);

  const conversation = useConversation({
    onConnect: () => console.log("Connected to ElevenLabs"),
    onDisconnect: () => console.log("Disconnected"),
    onError: (error) => console.error("Conversation error:", error),
    onMessage: (message) => console.log("Message:", message),
  });

  const startQuiz = useCallback(async () => {
    try {
      setStarted(true);

      // Get signed URL from our API
      const response = await fetch("/api/conversation");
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
  }, [conversation]);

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
        maxWidth: "500px",
        width: "100%",
        textAlign: "center",
        boxShadow: "0 20px 60px rgba(0,0,0,0.3)"
      }}>
        <h1 style={{
          fontSize: "48px",
          margin: "0 0 20px 0",
          color: "#667eea"
        }}>
          chAIld Quiz
        </h1>

        <p style={{
          fontSize: "24px",
          color: "#666",
          marginBottom: "40px"
        }}>
          Talk and answer fun questions!
        </p>

        {!started ? (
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
            Start Quiz! 🎤
          </button>
        ) : (
          <div>
            <div style={{
              fontSize: "24px",
              marginBottom: "30px",
              color: "#667eea",
              fontWeight: "bold"
            }}>
              {status === "connected" ? "🎤 Listening..." : "Connecting..."}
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
              Stop Quiz
            </button>
          </div>
        )}

        <div style={{
          marginTop: "40px",
          fontSize: "18px",
          color: "#999"
        }}>
          {status === "connected" && "Speak clearly and have fun!"}
        </div>
      </div>
    </div>
  );
}
