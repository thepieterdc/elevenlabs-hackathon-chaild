import type { AgeRange } from "~/types";

interface ImageData {
  url: string;
  description: string;
  category: string;
}

// Curated image topics by age range
const IMAGE_TOPICS = {
  "3-5": [
    { query: "cute puppy", category: "animals" },
    { query: "colorful balloon", category: "toys" },
    { query: "red apple fruit", category: "food" },
    { query: "toy car", category: "toys" },
    { query: "yellow duck", category: "animals" },
    { query: "rainbow", category: "nature" },
  ],
  "6-8": [
    { query: "lion", category: "animals" },
    { query: "dinosaur fossil", category: "science" },
    { query: "solar system", category: "space" },
    { query: "butterfly", category: "nature" },
    { query: "volcano", category: "geography" },
    { query: "robot", category: "technology" },
  ],
  "9-11": [
    { query: "mars rover", category: "space" },
    { query: "ancient pyramid", category: "history" },
    { query: "coral reef", category: "ocean" },
    { query: "microscope view", category: "science" },
    { query: "medieval castle", category: "history" },
    { query: "electric circuit", category: "technology" },
  ],
};

export async function getRandomImage(ageRange: AgeRange): Promise<ImageData> {
  const topics = IMAGE_TOPICS[ageRange];
  const randomTopic = topics[Math.floor(Math.random() * topics.length)];

  // Using Unsplash API for high-quality, child-appropriate images
  const unsplashAccessKey = process.env.UNSPLASH_ACCESS_KEY;

  if (!unsplashAccessKey) {
    // Fallback to a placeholder service
    return {
      url: `https://picsum.photos/seed/${randomTopic.query}/600/400`,
      description: randomTopic.query,
      category: randomTopic.category,
    };
  }

  try {
    const response = await fetch(
      `https://api.unsplash.com/photos/random?query=${encodeURIComponent(randomTopic.query)}&orientation=landscape`,
      {
        headers: {
          Authorization: `Client-ID ${unsplashAccessKey}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error("Unsplash API error");
    }

    const data = await response.json();

    return {
      url: data.urls.regular,
      description: data.alt_description || randomTopic.query,
      category: randomTopic.category,
    };
  } catch (error) {
    console.error("Error fetching image:", error);
    // Fallback
    return {
      url: `https://picsum.photos/seed/${randomTopic.query}/600/400`,
      description: randomTopic.query,
      category: randomTopic.category,
    };
  }
}

// Sound URLs - could be from a CDN or sound library
const SOUND_LIBRARY = {
  "3-5": [
    { url: "/sounds/dog-bark.mp3", description: "a dog barking", answer: "dog" },
    { url: "/sounds/cat-meow.mp3", description: "a cat meowing", answer: "cat" },
    { url: "/sounds/cow-moo.mp3", description: "a cow mooing", answer: "cow" },
    { url: "/sounds/rain.mp3", description: "rain falling", answer: "rain" },
  ],
  "6-8": [
    { url: "/sounds/thunder.mp3", description: "thunder", answer: "thunder" },
    { url: "/sounds/ocean-waves.mp3", description: "ocean waves", answer: "ocean" },
    { url: "/sounds/train.mp3", description: "a train", answer: "train" },
    { url: "/sounds/helicopter.mp3", description: "a helicopter", answer: "helicopter" },
  ],
  "9-11": [
    { url: "/sounds/whale.mp3", description: "a whale singing", answer: "whale" },
    { url: "/sounds/wind.mp3", description: "strong wind", answer: "wind" },
    { url: "/sounds/fire-crackling.mp3", description: "fire crackling", answer: "fire" },
    { url: "/sounds/waterfall.mp3", description: "a waterfall", answer: "waterfall" },
  ],
};

export function getRandomSound(ageRange: AgeRange) {
  const sounds = SOUND_LIBRARY[ageRange];
  return sounds[Math.floor(Math.random() * sounds.length)];
}
