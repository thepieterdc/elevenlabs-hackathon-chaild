/**
 * Sound effects utility for playing game sounds
 */

/**
 * List of available animal sound effect filenames
 */
export const ANIMAL_SOUNDS = [
  'cat.mp3',
  'dog.mp3',
  'donkey.mp3',
  'elephant.mp3',
  'owl.mp3',
  'snake.mp3',
  'whale.mp3',
] as const;

export type AnimalSound = typeof ANIMAL_SOUNDS[number];

/**
 * List of available sound effect filenames (includes animal sounds)
 */
export const SOUND_EFFECTS = [...ANIMAL_SOUNDS] as const;

export type SoundEffect = typeof SOUND_EFFECTS[number];

/**
 * Get the animal name from a sound filename (e.g., 'dog.mp3' -> 'dog')
 */
export function getAnimalName(soundFile: string): string {
  return soundFile.replace('.mp3', '');
}

/**
 * Get all animal names as an array
 */
export function getAnimalNames(): string[] {
  return ANIMAL_SOUNDS.map(getAnimalName);
}

/**
 * Play a sound effect
 * @param soundName - Name of the sound file (e.g., 'click.mp3')
 * @param volume - Volume level between 0 and 1 (default: 0.5)
 */
export function playSoundEffect(
  soundName: string,
  volume: number = 0.5
): void {
  try {
    const audio = new Audio(`/sounds/${soundName}`);
    audio.volume = Math.max(0, Math.min(1, volume));
    audio.play().catch((error) => {
      console.warn(`Failed to play sound effect ${soundName}:`, error);
    });
  } catch (error) {
    console.error(`Error playing sound effect ${soundName}:`, error);
  }
}

/**
 * Play a random sound effect from the available list
 * @param volume - Volume level between 0 and 1 (default: 0.5)
 */
export function playRandomSoundEffect(volume: number = 0.5): void {
  const randomSound = SOUND_EFFECTS[
    Math.floor(Math.random() * SOUND_EFFECTS.length)
  ];
  playSoundEffect(randomSound, volume);
}

/**
 * Play a random animal sound
 * @param volume - Volume level between 0 and 1 (default: 0.5)
 */
export function playRandomAnimalSound(volume: number = 0.5): void {
  const randomAnimal = ANIMAL_SOUNDS[
    Math.floor(Math.random() * ANIMAL_SOUNDS.length)
  ];
  playSoundEffect(randomAnimal, volume);
}

/**
 * Play a specific animal sound by name (e.g., 'dog', 'cat')
 * @param animalName - Name of the animal (without .mp3 extension)
 * @param volume - Volume level between 0 and 1 (default: 0.5)
 */
export function playAnimalSound(
  animalName: string,
  volume: number = 0.5
): void {
  const soundFile = `${animalName}.mp3`;
  playSoundEffect(soundFile, volume);
}

/**
 * Play a sound effect and return the audio element (for async operations)
 * @param soundName - Name of the sound file (e.g., 'click.mp3')
 * @param volume - Volume level between 0 and 1 (default: 0.5)
 * @returns Promise that resolves with the audio element when playback starts
 */
export async function playSoundEffectAsync(
  soundName: string,
  volume: number = 0.5
): Promise<HTMLAudioElement | null> {
  try {
    const audio = new Audio(`/sounds/${soundName}`);
    audio.volume = Math.max(0, Math.min(1, volume));
    await audio.play();
    return audio;
  } catch (error) {
    console.warn(`Failed to play sound effect ${soundName}:`, error);
    return null;
  }
}

/**
 * Play a random animal sound and return the audio element
 * @param volume - Volume level between 0 and 1 (default: 0.5)
 * @returns Promise that resolves with the audio element when playback starts
 */
export async function playRandomAnimalSoundAsync(
  volume: number = 0.5
): Promise<HTMLAudioElement | null> {
  const randomAnimal = ANIMAL_SOUNDS[
    Math.floor(Math.random() * ANIMAL_SOUNDS.length)
  ];
  return playSoundEffectAsync(randomAnimal, volume);
}

/**
 * Play a specific animal sound by name and return the audio element
 * @param animalName - Name of the animal (without .mp3 extension)
 * @param volume - Volume level between 0 and 1 (default: 0.5)
 * @returns Promise that resolves with the audio element when playback starts
 */
export async function playAnimalSoundAsync(
  animalName: string,
  volume: number = 0.5
): Promise<HTMLAudioElement | null> {
  const soundFile = `${animalName}.mp3`;
  return playSoundEffectAsync(soundFile, volume);
}

/**
 * Wait for an audio element to finish playing
 * @param audio - The audio element to wait for
 * @returns Promise that resolves when the audio finishes playing
 */
export function waitForAudioToFinish(audio: HTMLAudioElement): Promise<void> {
  return new Promise((resolve) => {
    const handleEnded = () => {
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
      resolve();
    };
    
    const handleError = () => {
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
      resolve();
    };
    
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);
    
    // Fallback: resolve after a maximum duration if audio duration is unknown
    if (isNaN(audio.duration)) {
      setTimeout(() => {
        handleEnded();
      }, 5000); // Max 5 seconds fallback
    }
  });
}

/**
 * Preload sound effects for better performance
 * @param soundNames - Array of sound names to preload
 */
export function preloadSoundEffects(soundNames: string[]): void {
  soundNames.forEach((soundName) => {
    const audio = new Audio(`/sounds/${soundName}`);
    audio.preload = 'auto';
  });
}

/**
 * Map of animal names to their emoji representations
 */
export const ANIMAL_EMOJIS: Record<string, string> = {
  cat: '🐱',
  dog: '🐶',
  donkey: '🫏',
  elephant: '🐘',
  owl: '🦉',
  snake: '🐍',
  whale: '🐋',
};

/**
 * Get the emoji for a specific animal
 * @param animalName - Name of the animal
 * @returns The emoji string for the animal, or undefined if not found
 */
export function getAnimalEmoji(animalName: string | undefined): string | undefined {
  if (!animalName) return undefined;
  return ANIMAL_EMOJIS[animalName.toLowerCase()];
}

/**
 * Get a random animal name from the available animals
 * @returns A random animal name
 */
export function getRandomAnimalName(): string {
  const animals = getAnimalNames();
  return animals[Math.floor(Math.random() * animals.length)];
}

