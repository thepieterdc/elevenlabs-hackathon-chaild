import { useConversation } from "@elevenlabs/react";
import { useCallback, useState, useEffect } from "react";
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
  const [soundMode, setSoundMode] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const conversation = useConversation({
    volume: conversationVolume,
    clientTools: {
      enterSoundMode: () => {
        setSoundMode(true);
        return 'Entering sound mode!';
      },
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
    },
    onDisconnect: () => {
      console.log("Disconnected");
      setGameStarted(false);
    },
    onError: (error) => console.error("Conversation error:", error),
    onMessage: (message) => {
      console.log("Message:", message);
      // Check if user said "sound" to enter sound mode
      const messageText = message.toLowerCase();
      if (messageText.includes('sound') && !soundMode) {
        setSoundMode(true);
      }
    },
  });

  // Auto-start conversation when component mounts
  useEffect(() => {
    const startConversation = async () => {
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
        console.error("Failed to start conversation:", error);
        setStarted(false);
      }
    };

    startConversation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const status = conversation.status;

  const togglePause = useCallback(async () => {
    if (isPaused) {
      // Resume conversation
      if (conversation.status === 'disconnected') {
        const response = await fetch(`/api/conversation?age=${childAge}`);
        const data = await response.json();
        if (data.signedUrl) {
          await conversation.startSession({
            signedUrl: data.signedUrl,
          });
        }
      }
      setIsPaused(false);
    } else {
      // Pause conversation
      await conversation.endSession();
      setIsPaused(true);
    }
  }, [isPaused, conversation, childAge]);

  return (
    <div style={{
      minHeight: "100vh",
      background: "#FFFAEB",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      fontFamily: "system-ui, -apple-system, sans-serif",
      padding: "20px",
      position: "relative"
    }}>
      {/* Puppet character at the top */}
      <div style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        marginBottom: "40px",
        zIndex: 1
      }}>
        <img 
          src="/images/puppet.png" 
          alt="Agent" 
          style={{
            maxWidth: "300px",
            width: "100%",
            height: "auto"
          }}
        />
      </div>

      {/* Two prompt cards */}
      <div style={{
        display: "flex",
        gap: "20px",
        justifyContent: "center",
        alignItems: "center",
        flexWrap: "wrap",
        maxWidth: "600px",
        width: "100%",
        zIndex: 1
      }}>
        {/* Say Sound Card */}
        <img 
          src="/images/saysound.png" 
          alt="Say sound" 
          style={{
            maxWidth: "250px",
            width: "100%",
            height: "auto",
            cursor: "pointer",
            transition: "transform 0.3s ease",
            transform: soundMode ? "scale(1.05)" : "scale(1)"
          }}
          onMouseEnter={(e) => {
            if (!soundMode) {
              e.currentTarget.style.transform = "scale(1.02)";
            }
          }}
          onMouseLeave={(e) => {
            if (!soundMode) {
              e.currentTarget.style.transform = "scale(1)";
            }
          }}
        />

        {/* Say Picture Card */}
        <img 
          src="/images/saypicture.png" 
          alt="Say picture" 
          style={{
            maxWidth: "250px",
            width: "100%",
            height: "auto",
            cursor: "pointer",
            transition: "transform 0.3s ease"
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = "scale(1.02)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = "scale(1)";
          }}
        />
      </div>

      {/* Pause/Play button in top right */}
      <button
        onClick={togglePause}
        style={{
          position: "absolute",
          top: "20px",
          right: "20px",
          background: "white",
          border: "none",
          borderRadius: "50%",
          width: "50px",
          height: "50px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          boxShadow: "0 2px 8px rgba(0, 0, 0, 0.15)",
          transition: "transform 0.2s ease",
          zIndex: 10
        }}
        onMouseEnter={(e) => e.currentTarget.style.transform = "scale(1.1)"}
        onMouseLeave={(e) => e.currentTarget.style.transform = "scale(1)"}
      >
        {isPaused ? (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M8 5V19L19 12L8 5Z" fill="#666"/>
          </svg>
        ) : (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="6" y="4" width="4" height="16" fill="#666"/>
            <rect x="14" y="4" width="4" height="16" fill="#666"/>
          </svg>
        )}
      </button>
    </div>
  );
}
