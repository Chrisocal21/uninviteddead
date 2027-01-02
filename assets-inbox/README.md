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

## Every time (Chris, Jan 1, 2027)

Chris drops in models as they come, and zip files too. He does not rename or sort them.

1. **Unzip every zip** into a folder of its own, and look at what is in there.
2. **Take every model:** the ones out of the zips, and the `.glb` files that lie beside them. If the name does not say what it is, look at the model, and give it a plain name like `footlocker`.
3. **Put each one where it belongs:** into the game when there is a job for it. The originals go to `assets-originals/in-the-game`, and what has no job yet goes to `assets-originals/not-used`.
   A whole pile that came together, like `2027-01-01-meshy`, moves as it is, with its notes, its pictures and its `ready` folder. Lists like `ASSET_STATUS.md` go to `assets-originals` too. They say what is finished and what is not, so never wipe one.
4. **Then wipe the folder:** the zips, the unpacked folders, all of it. Only this note stays. Never wipe a model that does not lie in one of those two places yet.
5. **Tell Chris in one line** what came in, and name whatever is broken or there twice.
