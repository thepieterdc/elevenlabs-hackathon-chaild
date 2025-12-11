import { useConversation } from "@elevenlabs/react";
import { useCallback, useState, useEffect } from "react";
import {
  playAnimalSound,
  getAnimalNames,
  playRandomAnimalSoundAsync,
  playAnimalSoundAsync,
  waitForAudioToFinish,
  getAnimalEmoji,
  getRandomAnimalName as generateAnimal
} from "~/utils/soundEffects";

// Centralized logging for all ElevenLabs events
const logEvent = (eventName: string, data?: any) => {
  const timestamp = new Date().toISOString();
  const logEntry = {
    timestamp,
    event: eventName,
    data: data || null
  };

  console.log(`[ElevenLabs Event] ${eventName}`, logEntry);

  // Store in window for easy access in console
  if (typeof window !== 'undefined') {
    if (!window.elevenLabsLogs) {
      window.elevenLabsLogs = [];
    }
    window.elevenLabsLogs.push(logEntry);

    // Keep only last 100 logs to prevent memory issues
    if (window.elevenLabsLogs.length > 100) {
      window.elevenLabsLogs.shift();
    }
  }
};

// Type declaration for window.elevenLabsLogs
declare global {
  interface Window {
    elevenLabsLogs?: Array<{ timestamp: string; event: string; data: any }>;
  }
}

export default function Index() {
  const [started, setStarted] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [childAge, setChildAge] = useState(4);
  const [conversationVolume, setConversationVolume] = useState(1.0);
  const [soundMode, setSoundMode] = useState(false);
  const [pictureMode, setPictureMode] = useState(false);
  const [currentAnimalEmoji, setCurrentAnimalEmoji] = useState<{ animal: string; emoji: string } | null>(null);
  const [isPaused, setIsPaused] = useState(false);

  const conversation = useConversation({
    volume: conversationVolume,
    onConnect: () => {
      logEvent('onConnect');
      setGameStarted(true);
    },
    onDisconnect: () => {
      logEvent('onDisconnect');
      setGameStarted(false);
    },
    onError: (error) => {
      logEvent('onError', { error: error?.message || error, errorObject: error });
      console.error("Conversation error:", error);
    },
    onMessage: (message) => {
      logEvent('onMessage', { message, messageType: typeof message });

      // Check if agent is signaling mode switch through messages
      const messageText = typeof message === 'string' ? message.toLowerCase() : '';

      // Detect explicit mode switches from agent
      if (messageText.includes('entering sound mode') ||
          messageText.includes('switching to sound') ||
          messageText.includes('sound mode activated')) {
        setSoundMode(true);
        logEvent('soundModeActivated', { source: 'message' });
      }
    },
    onAudio: (audioData) => {
      logEvent('onAudio', {
        hasData: !!audioData,
        dataType: typeof audioData,
        dataLength: audioData?.length || 0
      });
    },
    onModeChange: (mode) => {
      logEvent('onModeChange', { mode });
    },
    onStatusChange: (status) => {
      logEvent('onStatusChange', { status });
    },
    onCanSendFeedbackChange: (canSend) => {
      logEvent('onCanSendFeedbackChange', { canSend });
    },
    onDebug: (debugInfo) => {
      logEvent('onDebug', { debugInfo });
    },
    onUnhandledClientToolCall: (toolName, parameters) => {
      logEvent('onUnhandledClientToolCall', { toolName, parameters });
      console.warn('Unhandled client tool call:', toolName, parameters);
    },
    onVadScore: (score) => {
      logEvent('onVadScore', { score });
    },
    onToolCall: async (toolName: string, parameters: any) => {
      logEvent('onToolCall', { toolName, parameters });

      // Detect when agent switches to sound mode
      if (toolName === 'enterSoundMode') {
        setSoundMode(true);
        logEvent('soundModeActivated', { source: 'toolCall', toolName });
      }

      // Also detect when playAnimalSound is called as an indicator
      if (toolName === 'playAnimalSound' && !soundMode) {
        setSoundMode(true);
        logEvent('soundModeActivated', { source: 'playAnimalSound' });
      }
    },
    clientTools: {
      enterSoundMode: () => {
        setSoundMode(true);
        console.log('Sound mode activated via tool');
        return 'Entering sound mode!';
      },
      enterSoundMode: () => {
        logEvent('clientToolCalled', { toolName: 'enterSoundMode' });
        setSoundMode(true);
        setPictureMode(false);
        setCurrentAnimalEmoji(null);
        return 'Entering sound mode!';
      },
      enterPictureMode: () => {
        setPictureMode(true);
        setSoundMode(false);
        return 'Entering picture mode!';
      },
      getRandomAnimalName: generateAnimal,
      showAnimalEmoji: ({ animal }: { animal?: string }) => {
        const emoji = getAnimalEmoji(animal);
        if (emoji) {
          setCurrentAnimalEmoji({ animal: animal, emoji });
          return `Showing ${animal} emoji: ${emoji}`;
        }

        return `Could not find emoji for ${animal}`;
      },
      playAnimalSound: async ({ animal, random }: { animal?: string; random?: boolean }) => {
        logEvent('clientToolCalled', { toolName: 'playAnimalSound', parameters: { animal, random } });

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
            logEvent('animalSoundPlayed', { type: 'random' });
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
              logEvent('animalSoundPlayed', { type: 'specific', animal: animalLower });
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
              logEvent('animalSoundPlayed', { type: 'fallback', requestedAnimal: animalLower });
              return `Animal "${animal}" not found. Playing a random animal sound instead!`;
            }
          }
        } catch (error) {
          logEvent('animalSoundError', { error: error?.message || error });
          console.error('Error playing animal sound:', error);
          // Ensure volume is restored even on error
          setConversationVolume(1.0);
          return 'Sorry, I had trouble playing the sound.';
        }
      },
    },
  });

  // Auto-start conversation when component mounts
  useEffect(() => {
    const startConversation = async () => {
      try {
        logEvent('sessionStartAttempt', { childAge });
        setStarted(true);

        // Determine current mode
        const mode = pictureMode ? 'picture' : soundMode ? 'sound' : 'none';

        // Get signed URL from our API with age and mode parameters
        const response = await fetch(`/api/conversation?age=${childAge}&mode=${mode}`);
        const data = await response.json();

        if (data.signedUrl) {
          logEvent('sessionStart', { signedUrl: data.signedUrl.substring(0, 50) + '...' });
          await conversation.startSession({
            signedUrl: data.signedUrl,
          });
        } else {
          logEvent('sessionStartFailed', { reason: 'No signedUrl received' });
        }
      } catch (error) {
        logEvent('sessionStartError', { error: error?.message || error });
        console.error("Failed to start conversation:", error);
        setStarted(false);
      }
    };

    startConversation();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Expose logs helper function to window for easy debugging
  useEffect(() => {
    if (typeof window !== 'undefined') {
      (window as any).getElevenLabsLogs = () => {
        return window.elevenLabsLogs || [];
      };
      (window as any).clearElevenLabsLogs = () => {
        if (window.elevenLabsLogs) {
          window.elevenLabsLogs = [];
        }
      };
      (window as any).exportElevenLabsLogs = () => {
        const logs = window.elevenLabsLogs || [];
        const blob = new Blob([JSON.stringify(logs, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `elevenlabs-logs-${new Date().toISOString()}.json`;
        a.click();
        URL.revokeObjectURL(url);
      };
    }
  }, []);

  const status = conversation.status;

  const togglePause = useCallback(async () => {
    if (isPaused) {
      // Resume conversation
      logEvent('sessionResume');
      if (conversation.status === 'disconnected') {
        const mode = pictureMode ? 'picture' : soundMode ? 'sound' : 'none';
        const response = await fetch(`/api/conversation?age=${childAge}&mode=${mode}`);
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
      logEvent('sessionPause');
      await conversation.endSession();
      setIsPaused(true);
    }
  }, [isPaused, conversation, childAge, pictureMode, soundMode]);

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

      {/* Animal emoji display for picture mode */}
      {pictureMode && currentAnimalEmoji && (
        <div style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          marginBottom: "30px",
          zIndex: 1
        }}>
          <div style={{
            fontSize: "150px",
            lineHeight: "1",
            background: "white",
            borderRadius: "20px",
            padding: "30px 40px",
            boxShadow: "0 4px 12px rgba(0, 0, 0, 0.1)",
            animation: "fadeIn 0.3s ease-in"
          }}>
            {currentAnimalEmoji.emoji}
          </div>
        </div>
      )}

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
        <div style={{
          position: "relative",
          transition: "transform 0.3s ease, filter 0.3s ease",
          transform: soundMode ? "scale(1.05)" : "scale(1)",
          filter: soundMode ? "brightness(1.1)" : "brightness(1)",
        }}>
          <img
            src="/images/saysound.png"
            alt="Say sound"
            style={{
              maxWidth: "250px",
              width: "100%",
              height: "auto",
              cursor: "pointer",
              transition: "transform 0.3s ease",
              display: "block"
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
          {soundMode && (
            <div style={{
              position: "absolute",
              top: "-10px",
              right: "-10px",
              background: "#4CAF50",
              borderRadius: "50%",
              width: "24px",
              height: "24px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 2px 8px rgba(76, 175, 80, 0.4)",
              animation: "pulse 2s infinite"
            }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" fill="white"/>
              </svg>
            </div>
          )}
        </div>

        {/* Say Picture Card */}
        <img
          src="/images/saypicture.png"
          alt="Say picture"
          style={{
            maxWidth: "250px",
            width: "100%",
            height: "auto",
            cursor: "pointer",
            transition: "transform 0.3s ease",
            transform: pictureMode ? "scale(1.05)" : "scale(1)"
          }}
          onMouseEnter={(e) => {
            if (!pictureMode) {
              e.currentTarget.style.transform = "scale(1.02)";
            }
          }}
          onMouseLeave={(e) => {
            if (!pictureMode) {
              e.currentTarget.style.transform = "scale(1)";
            }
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
