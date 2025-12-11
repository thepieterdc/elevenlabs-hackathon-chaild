# Sound Effects Directory

Place your sound effect files (`.mp3`, `.wav`, `.ogg`, etc.) in this directory.

## Example Sound Files

You can add sound effects like:
- `click.mp3` - Button click sound
- `success.mp3` - Success/celebration sound
- `error.mp3` - Error sound
- `pop.mp3` - Pop/bubble sound
- `ding.mp3` - Notification ding

## Usage

The sound effects are automatically available through the `playSoundEffect()` and `playRandomSoundEffect()` functions in `app/utils/soundEffects.ts`.

## Supported Formats

- MP3 (recommended for browser compatibility)
- WAV
- OGG

Make sure to update the `SOUND_EFFECTS` array in `app/utils/soundEffects.ts` when you add new sound files.

