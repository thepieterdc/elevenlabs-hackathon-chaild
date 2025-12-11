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
  const [conversationVolume, setConversationVolume] = useState(1.0);
  const [soundMode, setSoundMode] = useState(false);
  const [pictureMode, setPictureMode] = useState(false);
  const [currentAnimalEmoji, setCurrentAnimalEmoji] = useState<{ animal: string; emoji: string } | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [currentGame, setCurrentGame] = useState<string | null>(null);
  
  const childAge = 4; // Fixed age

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
    onError: (error: any) => {
      logEvent('onError', { error: error?.message || String(error), errorObject: error });
      console.error("Conversation error:", error);
    },
    onMessage: (message: any) => {
      logEvent('onMessage', { message, messageType: typeof message });

      // Check if agent is signaling mode switch through messages
      const messageText = typeof message === 'string' ? message.toLowerCase() : String(message || '').toLowerCase();
      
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
    onUnhandledClientToolCall: (toolCall) => {
      logEvent('onUnhandledClientToolCall', { toolCall });
      console.warn('Unhandled client tool call:', toolCall);
      
      // Handle different tool call formats
      // Format 1: { tool_name: "select_game", parameters: { game: "sound" } }
      // Format 2: (toolName, parameters) - function parameters
      let toolName: string | undefined;
      let parameters: any;
      
      if (typeof toolCall === 'object' && toolCall !== null) {
        // It's an object with tool_name or toolName property
        toolName = (toolCall as any).tool_name || (toolCall as any).toolName;
        parameters = (toolCall as any).parameters || toolCall;
      } else {
        // It might be passed as separate arguments, but this callback only receives one
        toolName = toolCall as any;
        parameters = {};
      }
      
      // Handle select_game tool call
      if (toolName === 'select_game') {
        const game = parameters?.game;
        logEvent('selectGameDetected', { toolName, parameters, game });
        if (game === 'sound' || game === 'picture') {
          logEvent('gameSelected', { game });
          setCurrentGame(game);
          if (game === 'sound') {
            setSoundMode(true);
            setPictureMode(false);
          } else if (game === 'picture') {
            setPictureMode(true);
            setSoundMode(false);
          }
        }
      }
    },
    onVadScore: (score) => {
      logEvent('onVadScore', { score });
    },
    onToolCall: async (toolNameOrCall: string | any, parameters?: any) => {
      // Handle both formats: (toolName, parameters) or (toolCallObject)
      let toolName: string;
      let toolParams: any;
      
      if (typeof toolNameOrCall === 'string') {
        // Format: (toolName: string, parameters: any)
        toolName = toolNameOrCall;
        toolParams = parameters || {};
      } else {
        // Format: (toolCall: { tool_name, parameters, ... })
        const toolCall = toolNameOrCall;
        toolName = toolCall?.tool_name || toolCall?.toolName || '';
        toolParams = toolCall?.parameters || toolCall || {};
      }
      
      logEvent('onToolCall', { toolName, parameters: toolParams, raw: toolNameOrCall });
      
      // Handle select_game tool call
      if (toolName === 'select_game') {
        const game = toolParams?.game;
        logEvent('selectGameDetected', { toolName, parameters: toolParams, game });
        if (game === 'sound' || game === 'picture') {
          logEvent('gameSelected', { game });
          setCurrentGame(game);
          if (game === 'sound') {
            setSoundMode(true);
            setPictureMode(false);
          } else if (game === 'picture') {
            setPictureMode(true);
            setSoundMode(false);
          }
        }
      }
      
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
      go_back: () => {
        logEvent('clientToolCalled', { toolName: 'go_back' });
        setCurrentGame(null);
        setSoundMode(false);
        setPictureMode(false);
        setCurrentAnimalEmoji(null);
        return 'Returning to main menu!';
      },
      getRandomAnimalName: generateAnimal,
      showAnimalEmoji: ({ animal }: { animal?: string }) => {
        if (!animal) {
          return 'No animal specified';
        }
        const emoji = getAnimalEmoji(animal);
        if (emoji) {
          setCurrentAnimalEmoji({ animal: animal, emoji: emoji });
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
        } catch (error: any) {
          logEvent('animalSoundError', { error: error?.message || String(error) });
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
        logEvent('sessionStartAttempt', { childAge: 4 });
        setStarted(true);


        // Determine current mode
        const mode = pictureMode ? 'picture' : soundMode ? 'sound' : 'none';

        // Get signed URL from our API with age parameter
        const response = await fetch(`/api/conversation?age=4&mode=${mode}`);
        const data = await response.json();

        if (data.signedUrl) {
          logEvent('sessionStart', { signedUrl: data.signedUrl.substring(0, 50) + '...' });
          await conversation.startSession({
            signedUrl: data.signedUrl,
          });
        } else {
          logEvent('sessionStartFailed', { reason: 'No signedUrl received' });
        }
      } catch (error: any) {
        logEvent('sessionStartError', { error: error?.message || String(error) });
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
        const response = await fetch(`/api/conversation?age=4&mode=${mode}`);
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
  }, [isPaused, conversation, pictureMode, soundMode]);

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
      {/* Sound Game UI */}
      {currentGame === 'sound' ? (
        <div style={{
          width: "100%",
          maxWidth: "1000px",
          display: "flex",
          flexDirection: "column",
          gap: "40px",
          padding: "40px 20px"
        }}>
          {/* Top section with character and question */}
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: "40px",
            width: "100%",
            paddingBottom: "20px"
          }}>
            {/* Character in upper left */}
            <div style={{
              flexShrink: 0,
              position: "relative"
            }}>
              <img 
                src="/images/puppet.png" 
                alt="Agent" 
                style={{
                  width: "180px",
                  height: "auto",
                  filter: "drop-shadow(0 4px 12px rgba(0, 0, 0, 0.1))"
                }}
              />
            </div>
            
            {/* Question text */}
            <div style={{
              flex: 1,
              display: "flex",
              alignItems: "center"
            }}>
              <h1 style={{
                fontSize: "clamp(28px, 5vw, 48px)",
                fontWeight: "700",
                color: "#FF6B9D",
                margin: 0,
                lineHeight: "1.2",
                textShadow: "0 2px 4px rgba(255, 107, 157, 0.2)",
                letterSpacing: "-0.5px"
              }}>
                What makes this sound?
              </h1>
            </div>
          </div>

          {/* Sound display box */}
          <div style={{
            width: "100%",
            minHeight: "400px",
            backgroundImage: "url('/images/prompt-gradient.png')",
            backgroundSize: "cover",
            backgroundPosition: "center",
            backgroundRepeat: "no-repeat",
            borderRadius: "32px",
            border: "3px solid rgba(255, 255, 255, 0.8)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 8px 32px rgba(0, 0, 0, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.5)",
            position: "relative",
            overflow: "hidden"
          }}>
            {/* Decorative overlay */}
            <div style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0) 100%)",
              pointerEvents: "none"
            }} />
            
            {/* Sound icon */}
            <div style={{
              position: "relative",
              zIndex: 1,
              animation: "pulse 2s ease-in-out infinite"
            }}>
              <svg width="140" height="140" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M3 9V15H7L12 20V4L7 9H3ZM16.5 12C16.5 10.23 15.48 8.71 14 7.97V16.02C15.48 15.29 16.5 13.77 16.5 12ZM14 3.23V5.29C16.89 6.15 19 8.83 19 12C19 15.17 16.89 17.85 14 18.71V20.77C18.01 19.86 21 16.28 21 12C21 7.72 18.01 4.14 14 3.23Z" fill="#5EC4B0" opacity="0.9"/>
              </svg>
            </div>
          </div>
        </div>
      ) : currentGame === 'picture' ? (
        <div style={{
          width: "100%",
          maxWidth: "1000px",
          display: "flex",
          flexDirection: "column",
          gap: "40px",
          padding: "40px 20px"
        }}>
          {/* Top section with character and question */}
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: "40px",
            width: "100%",
            paddingBottom: "20px"
          }}>
            {/* Character in upper left */}
            <div style={{
              flexShrink: 0,
              position: "relative"
            }}>
              <img 
                src="/images/puppet.png" 
                alt="Agent" 
                style={{
                  width: "180px",
                  height: "auto",
                  filter: "drop-shadow(0 4px 12px rgba(0, 0, 0, 0.1))"
                }}
              />
            </div>
            
            {/* Question text */}
            <div style={{
              flex: 1,
              display: "flex",
              alignItems: "center"
            }}>
              <h1 style={{
                fontSize: "clamp(28px, 5vw, 48px)",
                fontWeight: "700",
                color: "#5B9BD5",
                margin: 0,
                lineHeight: "1.2",
                textShadow: "0 2px 4px rgba(91, 155, 213, 0.2)",
                letterSpacing: "-0.5px"
              }}>
                What animal is this?
              </h1>
            </div>
          </div>

          {/* Picture display box */}
          <div style={{
            width: "100%",
            minHeight: "400px",
            backgroundImage: "url('/images/prompt-gradient.png')",
            backgroundSize: "cover",
            backgroundPosition: "center",
            backgroundRepeat: "no-repeat",
            borderRadius: "32px",
            border: "3px solid rgba(255, 255, 255, 0.8)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 8px 32px rgba(0, 0, 0, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.5)",
            position: "relative",
            overflow: "hidden"
          }}>
            {/* Decorative overlay */}
            <div style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0) 100%)",
              pointerEvents: "none"
            }} />
            
            {/* Animal emoji display */}
            {currentAnimalEmoji ? (
              <div style={{
                position: "relative",
                zIndex: 1,
                fontSize: "200px",
                lineHeight: "1",
                animation: "fadeIn 0.5s ease-in"
              }}>
                {currentAnimalEmoji.emoji}
              </div>
            ) : (
              <div style={{
                position: "relative",
                zIndex: 1,
                fontSize: "120px",
                opacity: 0.5
              }}>
                🖼️
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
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
        </>
      )}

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
