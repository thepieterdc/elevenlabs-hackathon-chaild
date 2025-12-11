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
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const sessionStartTime = useRef(Date.now());
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const silenceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const maxRecordingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Auto-start greeting on mount
  useEffect(() => {
    // Speak the initial greeting
    speakMessage(greeting);
  }, []);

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

      setIsSpeaking(true);

      // Track when audio ends - automatically start listening for response
      audio.onended = () => {
        setIsSpeaking(false);
        // Automatically start listening after agent finishes speaking
        setTimeout(() => {
          if (isSessionActive) {
            startRecording();
          }
        }, 500); // Small delay before starting to listen
      };

      audio.onerror = () => {
        setIsSpeaking(false);
      };

      audio.play().catch(err => {
        console.error("Audio playback error:", err);
        setIsSpeaking(false);
      });
    } catch (error) {
      console.error("TTS error:", error);
      setIsSpeaking(false);
    }
  };

  const startRecording = async () => {
    if (!isSessionActive || isProcessing || isRecording) return;

    // Stop any playing audio if the user wants to speak
    if (audioRef.current && isSpeaking) {
      audioRef.current.pause();
      setIsSpeaking(false);
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Set up audio analysis for voice activity detection
      const audioContext = new AudioContext();
      audioContextRef.current = audioContext;
      const analyser = audioContext.createAnalyser();
      analyserRef.current = analyser;
      const microphone = audioContext.createMediaStreamSource(stream);
      microphone.connect(analyser);
      analyser.fftSize = 512;

      // Try to use audio/mp4 or audio/webm;codecs=opus
      let options = { mimeType: "audio/webm;codecs=opus" };

      if (!MediaRecorder.isTypeSupported(options.mimeType)) {
        console.log("audio/webm;codecs=opus not supported, trying audio/webm");
        options = { mimeType: "audio/webm" };
      }

      if (!MediaRecorder.isTypeSupported(options.mimeType)) {
        console.log("audio/webm not supported, using default");
        options = { mimeType: "" } as any;
      }

      console.log("Recording with mimeType:", options.mimeType || "default");

      const mediaRecorder = new MediaRecorder(stream, options.mimeType ? options : undefined);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          console.log("Received audio chunk:", event.data.size, "bytes");
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const mimeType = mediaRecorder.mimeType || "audio/webm";
        console.log("Recording stopped, chunks:", audioChunksRef.current.length, "mimeType:", mimeType);
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        console.log("Created audio blob:", audioBlob.size, "bytes");

        // Clean up
        if (audioContextRef.current) {
          audioContextRef.current.close();
          audioContextRef.current = null;
        }
        stream.getTracks().forEach(track => track.stop());
        streamRef.current = null;

        await processVoiceInput(audioBlob);
      };

      mediaRecorder.start();
      setIsRecording(true);
      setIsListening(true);

      // Start voice activity detection
      startVoiceActivityDetection();

      // Maximum recording time: 15 seconds
      maxRecordingTimeoutRef.current = setTimeout(() => {
        console.log("Max recording time reached");
        stopRecording();
      }, 15000);
    } catch (error) {
      console.error("Error accessing microphone:", error);
      setCurrentMessage("I need permission to use your microphone. Please check your browser settings!");
    }
  };

  const startVoiceActivityDetection = () => {
    if (!analyserRef.current) return;

    const analyser = analyserRef.current;
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    let silenceStart = Date.now();
    let hasDetectedSpeech = false;
    const SILENCE_THRESHOLD = 30; // Adjust based on testing
    const SILENCE_DURATION = 2000; // 2 seconds of silence
    const MIN_SPEECH_DURATION = 500; // Must speak for at least 0.5 seconds

    const checkAudioLevel = () => {
      if (!isRecording || !analyserRef.current) return;

      analyser.getByteFrequencyData(dataArray);
      const average = dataArray.reduce((a, b) => a + b) / bufferLength;

      console.log("Audio level:", average);

      if (average > SILENCE_THRESHOLD) {
        // Speech detected
        if (!hasDetectedSpeech && Date.now() - silenceStart > MIN_SPEECH_DURATION) {
          hasDetectedSpeech = true;
          console.log("Speech detected");
        }
        silenceStart = Date.now();
      } else if (hasDetectedSpeech) {
        // Silence detected after speech
        const silenceDuration = Date.now() - silenceStart;
        if (silenceDuration > SILENCE_DURATION) {
          console.log("Silence detected, stopping recording");
          stopRecording();
          return;
        }
      }

      // Continue checking
      requestAnimationFrame(checkAudioLevel);
    };

    checkAudioLevel();
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      // Clear timeouts
      if (silenceTimeoutRef.current) {
        clearTimeout(silenceTimeoutRef.current);
        silenceTimeoutRef.current = null;
      }
      if (maxRecordingTimeoutRef.current) {
        clearTimeout(maxRecordingTimeoutRef.current);
        maxRecordingTimeoutRef.current = null;
      }

      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setIsListening(false);
    }
  };

  const processVoiceInput = async (audioBlob: Blob) => {
    setIsProcessing(true);

    try {
      console.log("Processing audio blob:", audioBlob.size, "bytes, type:", audioBlob.type);

      // Send audio to STT endpoint
      const formData = new FormData();
      formData.append("audio", audioBlob, "recording.webm");

      const sttResponse = await fetch("/api/stt", {
        method: "POST",
        body: formData,
      });

      const sttData = await sttResponse.json();
      console.log("STT response:", sttData);

      if (sttData.error) {
        console.error("STT API error:", sttData.error, sttData.details);
        setCurrentMessage(`I had trouble understanding. ${sttData.details || "Please try again!"}`);
        setIsProcessing(false);
        return;
      }

      if (!sttData.text || sttData.text.trim() === "") {
        setCurrentMessage("I couldn't hear that clearly. Can you try again?");
        setIsProcessing(false);
        return;
      }

      const message = sttData.text;
      console.log("Transcribed text:", message);

      // Send transcribed text to chat
      const chatResponse = await fetch("/api/chat", {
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

      const chatData = await chatResponse.json();

      if (chatData.response) {
        // Check if response contains [NEXT] marker
        const shouldLoadNext = chatData.response.includes("[NEXT]");
        const cleanResponse = chatData.response.replace("[NEXT]", "").trim();

        setCurrentMessage(cleanResponse);
        setConversationHistory(chatData.conversationHistory);
        speakMessage(cleanResponse);

        // If [NEXT] marker found, load new content after speaking
        if (shouldLoadNext && (currentMode === "image-explorer" || currentMode === "partial-reveal")) {
          // Wait for the audio to finish, then load new content
          setTimeout(async () => {
            await loadNewContent();
          }, 3000); // Wait 3 seconds for the celebration to be heard
        }
      }
    } catch (error) {
      console.error("Error processing voice input:", error);
      setCurrentMessage("Oops! I had a little trouble. Can you try speaking again?");
    } finally {
      setIsProcessing(false);
    }
  };

  const loadNewContent = async () => {
    if (!isSessionActive) return;

    try {
      const response = await fetch(`/api/media?type=image&ageRange=${profile.ageRange}`);
      const imageData = await response.json();
      setCurrentImage(imageData);

      // Clear conversation history for new content
      setConversationHistory([]);

      const message = currentMode === "image-explorer"
        ? "Here's something new to explore! What do you see?"
        : "Ready for another mystery? What clues can you find?";

      setCurrentMessage(message);
      speakMessage(message);
    } catch (error) {
      console.error("Error loading new content:", error);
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
          <div className={`avatar ${isListening ? "listening" : ""}`}>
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

        {/* Voice Status Indicator */}
        {isSessionActive && (
          <div style={{ marginTop: "2rem", textAlign: "center" }}>
            <div style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "1rem",
              padding: "1.5rem 2rem",
              background: isRecording
                ? "linear-gradient(135deg, rgba(244, 63, 94, 0.1) 0%, rgba(225, 29, 72, 0.1) 100%)"
                : isSpeaking
                ? "linear-gradient(135deg, rgba(16, 185, 129, 0.1) 0%, rgba(5, 150, 105, 0.1) 100%)"
                : isProcessing
                ? "linear-gradient(135deg, rgba(156, 163, 175, 0.1) 0%, rgba(107, 114, 128, 0.1) 100%)"
                : "transparent",
              borderRadius: "50px",
              border: `2px solid ${isRecording ? "#f43f5e" : isSpeaking ? "#10b981" : isProcessing ? "#9ca3af" : "transparent"}`,
              transition: "all 0.3s ease",
            }}>
              <div style={{
                fontSize: "2.5rem",
                animation: isRecording || isSpeaking ? "pulse 1.5s ease-in-out infinite" : "none",
              }}>
                {isProcessing ? "🤔" : isRecording ? "🎤" : isSpeaking ? "🔊" : "💤"}
              </div>
              <div style={{ fontSize: "1.1rem", fontWeight: "500", color: "#333" }}>
                {isProcessing
                  ? "Thinking..."
                  : isRecording
                  ? "Listening..."
                  : isSpeaking
                  ? "Speaking..."
                  : "Idle"}
              </div>
            </div>
          </div>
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
