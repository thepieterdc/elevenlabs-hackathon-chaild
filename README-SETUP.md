# chAIld - Setup Instructions

A voice-first AI companion for children that sparks curiosity through interactive learning.

## Prerequisites

- Node.js 20+
- pnpm (or npm/yarn)
- OpenAI API key
- ElevenLabs API key

## Installation

1. **Install dependencies:**
```bash
pnpm install
```

2. **Set up environment variables:**

Copy the example environment file:
```bash
cp .env.example .env
```

Edit `.env` and add your API keys:
- **OPENAI_API_KEY**: Get from https://platform.openai.com/api-keys
- **ELEVENLABS_API_KEY**: Get from https://elevenlabs.io/
- **UNSPLASH_ACCESS_KEY**: (Optional) Get from https://unsplash.com/developers

3. **Run the development server:**
```bash
pnpm dev
```

4. **Open your browser:**
Navigate to `http://localhost:5173`

## Usage

### Parental Setup
1. On first visit, you'll be directed to the setup page
2. Enter your child's age (3-11)
3. Select session length (5-30 minutes)
4. Choose learning modes appropriate for their age
5. Optionally add blocked topics

### Learning Modes

**Sound Explorer** (Ages 3-8)
- Children guess animal or environmental sounds
- Encourages listening skills and recognition

**Image Explorer** (Ages 3-11)
- Children explore and discuss images
- Develops observation and vocabulary

**Partial Reveal** (Ages 6-11)
- Uses deductive reasoning to guess partially hidden images
- Builds critical thinking skills

**Inquiry Builder** (Ages 6-11)
- Helps children learn to ask better questions
- Develops curiosity and questioning skills

## Features

- **Voice-First Interaction**: ElevenLabs TTS brings chAIld to life with expressive voices
- **Age-Appropriate**: Automatically adjusts language, complexity, and content
- **Safe Learning**: Parental controls, content filters, and session limits
- **Multimodal**: Combines voice, images, and text for rich learning
- **Privacy-First**: No persistent recordings, session-based only

## Technical Stack

- **Framework**: Remix (React Router)
- **Runtime**: Node.js
- **AI**: OpenAI GPT-4o-mini
- **Voice**: ElevenLabs TTS
- **Images**: Unsplash API (with fallbacks)
- **Styling**: Custom CSS

## Development

```bash
# Type checking
pnpm typecheck

# Build for production
pnpm build

# Start production server
pnpm start
```

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `OPENAI_API_KEY` | Yes | OpenAI API key for conversation |
| `ELEVENLABS_API_KEY` | Yes | ElevenLabs API key for voice |
| `UNSPLASH_ACCESS_KEY` | No | Unsplash for images (uses placeholders if not set) |
| `SESSION_SECRET` | Yes | Secret for session encryption |

## Architecture

```
app/
├── routes/
│   ├── _index.tsx           # Landing page (redirects to setup)
│   ├── setup.tsx             # Parental onboarding
│   ├── play.tsx              # Main interaction interface
│   ├── api.chat.tsx          # Conversation API
│   ├── api.tts.tsx           # Text-to-speech API
│   └── api.media.tsx         # Image/sound fetching API
├── services/
│   ├── conversation.server.ts  # LLM logic & prompts
│   ├── tts.server.ts           # ElevenLabs integration
│   └── media.server.ts         # Image/sound management
├── components/
│   └── PlayInterface.tsx       # Main UI component
├── types.ts                    # TypeScript definitions
└── session.server.ts           # Session management
```

## Safety & Privacy

- No audio recordings are stored
- All data is session-based only
- Parental controls for topics and duration
- Age-appropriate content filtering
- HTTPS recommended for production

## Troubleshooting

**Audio not playing:**
- Check browser permissions for audio
- Verify ELEVENLABS_API_KEY is set
- Check browser console for errors

**Images not loading:**
- UNSPLASH_ACCESS_KEY is optional - placeholders will be used
- Check internet connection

**Conversation not working:**
- Verify OPENAI_API_KEY is valid
- Check API quota/limits

## License

MIT

## Support

For issues or questions, please open an issue on GitHub.
