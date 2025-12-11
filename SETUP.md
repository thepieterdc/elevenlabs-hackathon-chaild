# chAIld - Animal Sounds Quiz

A voice-based interactive quiz game for young children using ElevenLabs conversational AI.

## Game Mode: Animal Sounds

Children listen to animal sounds and guess which animal makes them. Perfect for 3-5 year olds!

## Setup

1. **Install dependencies:**
   ```bash
   pnpm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and add your credentials:
   ```bash
   cp .env.example .env
   ```

   Required:
   - `ELEVENLABS_API_KEY` - Get from https://elevenlabs.io/
   - `ELEVENLABS_AGENT_ID` - Your conversational AI agent ID

3. **Configure your ElevenLabs Agent:**
   In the ElevenLabs dashboard, configure your agent with a prompt like:
   ```
   You are a fun quiz host for young children. Play an animal sound guessing game:
   - The conversation metadata includes the child's age and difficulty level
   - Adjust your vocabulary and complexity based on the child's age
   - For younger children (3-4): Use simple, common animals (dog, cat, cow)
   - For older children (7-8): Include more complex animals and patterns
   - Make an animal sound (e.g., "Woof woof!" or "Moo!")
   - Wait for the child to guess the animal
   - Celebrate correct answers with enthusiasm
   - Gently guide them if they're wrong
   - Keep it simple and encouraging
   ```

4. **Run the app:**
   ```bash
   pnpm dev
   ```

5. **Open in browser:**
   Navigate to `http://localhost:5173`

## How to Play

1. **Select child's age** using the slider (3-8 years)
   - Ages 3-4: Simple animals & sounds
   - Ages 5-6: More variety & challenges
   - Ages 7-8: Complex animals & patterns
2. Click "Start Playing!" button
3. Listen to the animal sound the AI makes
4. Say out loud what animal you think it is
5. Get instant feedback and encouragement
6. Keep playing through multiple animals!

## Features

- 🎤 Voice-based interaction (no typing needed)
- 🎚️ Age-configurable difficulty (3-8 years)
- 🐾 Animal sound guessing game
- ⭐ Positive reinforcement for all attempts
- 🎨 Colorful, child-friendly interface
- 📱 Works on desktop and mobile browsers
- 🧠 AI adapts to child's age level

## Technical Stack

- **Remix** - React framework
- **ElevenLabs Conversational AI** - Voice interaction and agent
- **TypeScript** - Type safety
- **Vite** - Build tool
