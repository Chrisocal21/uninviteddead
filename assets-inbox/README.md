# Asset drop folder

Drop anything here: models, textures, sounds, pictures of how something should look. Subfolders are fine.

Next to each file (or pack), add a short text file with:

1. **Where it came from:** the link, or "I made it".
2. **The license:** a copy of the license text or the page that states it.
3. **What it is for:** for example "front of the diner" or "pistol".

Best formats: `.glb` for models, `.png` or `.jpg` for textures, `.ogg`, `.wav` or `.mp3` for sounds.

Nothing in this folder goes public or into the game by itself. Git ignores everything here except this note.
A file moves into the game only after its license is checked, and then it gets a line in `CREDITS.md`.

## Use the asset library instead (Chris, Jan 2, 2027)

There is one folder for the models of all games now: `asset-library`, next to this game in the code folder. It is on Chris's computer only, and not in this repo.

- **New things go into `asset-library/_inbox`**, and not in here. Chris double-clicks "Sort the inbox", and every model gets its name, its folder and its picture.
- **Need a model?** Look there first: each folder has a `_gallery.jpg`, and `LIST.csv` has everything. Copy it into the game. Never move it out.
- **Read its license first.** It is in the folder's `README.md`. This repo is public: a file without a license that allows passing it on stays out.
- **Something lands in this folder anyway?** Move it to `asset-library/_inbox`, and leave only this note here.
