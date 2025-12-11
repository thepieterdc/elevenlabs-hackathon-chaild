# chAIld Quiz - Quick Setup

A simple voice-based quiz application for 3-year-old children using ElevenLabs.

## Setup

1. **Install dependencies:**
   ```bash
   pnpm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and add your API keys:
   ```bash
   cp .env.example .env
   ```

   Required:
   - `ELEVENLABS_API_KEY` - Get from https://elevenlabs.io/

3. **Run the app:**
   ```bash
   pnpm dev
   ```

4. **Open in browser:**
   Navigate to `http://localhost:5173`

## How It Works

- Click "Start Quiz!" to begin
- The AI will introduce itself and ask simple questions
- Children can speak their answers naturally
- The AI responds with encouragement and moves to the next question
- After 5 questions, the quiz ends with celebration

## Quiz Questions

The quiz asks age-appropriate questions for 3-year-olds:
1. What sound does a dog make?
2. What color is the sky?
3. How many fingers on one hand?
4. What does a cow say?
5. What is your favorite color?

## Technical Stack

- **Remix** - React framework
- **ElevenLabs Conversational AI** - Voice interaction
- **TypeScript** - Type safety
