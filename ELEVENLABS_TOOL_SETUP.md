# ElevenLabs Agent Tool Setup

## Adding the `playAnimalSound` Tool

To enable the agent to play animal sounds, you need to configure a client tool in your ElevenLabs agent dashboard.

### Step 1: Configure the Tool in ElevenLabs Dashboard

1. Go to your ElevenLabs agent settings
2. Navigate to the **Tools** or **Client Tools** section
3. Add a new client tool with the following configuration:

**Tool Name:** `playAnimalSound`

**Description:** 
```
Plays an animal sound effect. Can play a specific animal sound or a random one.
```

**Parameters:**
- `animal` (string, optional): The name of the animal to play. Available animals: cat, dog, donkey, elephant, owl, snake, whale
- `random` (boolean, optional): If true, plays a random animal sound. Defaults to false.

**Example Usage:**
- `playAnimalSound(animal: "dog")` - Plays the dog sound
- `playAnimalSound(random: true)` - Plays a random animal sound
- `playAnimalSound()` - Plays a random animal sound (default)

### Step 2: Tool Configuration Details

**Tool Type:** Client Tool (Client-side execution)

**Blocking:** **IMPORTANT:** Set as **blocking** so the agent waits for the sound to finish before continuing. This prevents the agent from speaking over the animal sound. The tool will automatically lower the agent's voice volume while the sound plays and restore it afterward.

### Step 3: Agent Prompt Enhancement

Update your agent's system prompt to encourage using the tool:

```
You are a fun quiz host for young children. Play an animal sound guessing game:
- Use the playAnimalSound tool to play actual animal sounds during the game
- When asking a child to guess an animal, call playAnimalSound with the animal name
- For example: "Let me play a sound for you!" *calls playAnimalSound(animal: "dog")*
- After playing the sound, ask "What animal makes that sound?"
- Celebrate correct answers with enthusiasm
- Gently guide them if they're wrong
- Keep it simple and encouraging
```

### Available Animals

The following animals have sound effects available:
- cat
- dog
- donkey
- elephant
- owl
- snake
- whale

### How It Works

When the agent calls `playAnimalSound`, the tool function in `app/routes/_index.tsx` will:
1. Check if an animal name was provided
2. Validate the animal name against available sounds
3. Play the sound effect at 70% volume
4. Return a confirmation message to the agent

If an invalid animal name is provided, it will fall back to playing a random sound.
