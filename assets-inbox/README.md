# Asset drop folder

Drop anything here: models, textures, sounds, pictures of how something should look. Subfolders are fine.

Next to each file (or pack), add a short text file with:

1. **Where it came from:** the link, or "I made it".
2. **The license:** a copy of the license text or the page that states it.
3. **What it is for:** for example "front of the diner" or "pistol".

Best formats: `.glb` for models, `.png` or `.jpg` for textures, `.ogg`, `.wav` or `.mp3` for sounds.

Nothing in this folder goes public or into the game by itself. Git ignores everything here except this note.
A file moves into the game only after its license is checked, and then it gets a line in `CREDITS.md`.

**This folder should be empty between jobs.** Once a model is in the game, its original moves to `assets-originals/in-the-game`. What is not used yet goes to `assets-originals/not-used`. Both stay on this computer.
