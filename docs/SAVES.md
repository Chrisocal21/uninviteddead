# Saves: several games, save points, a file you can send, and the cloud

*Belongs to Part 4 of the plan, tasks H.34 and H.4. The map of all parts is in [MASTER.md](../MASTER.md). Goes with [PLAYING_TOGETHER.md](PLAYING_TOGETHER.md).*

**Chris, Dec 31, 2026, 1:44 PM:** "This is your save. You should be able to save different save points and save those on your computer. We're going to have cloud, of course: somebody hops on and plays, logs off after saving, and the next time he's still at the same point. But I definitely want to have the ability to save your playthrough and send it. If I was the host, I'd have the host save file, and I could send it to him and he can play it. And once he's done with it, he just has to save it. Satisfactory does this the best."

And: the game does not stay in the browser forever. It becomes an app, and later an .exe.

**Jan 1, 2027: the newest word on it is in [TWO_LANES.md](TWO_LANES.md), "First of all", 2:** five slots, all in the browser. Save points, the file to send and the cloud come after that.

## How Satisfactory does it (looked up)

- Each game has a name, and any number of saves in it. **Every save is one file** in a folder on your computer ([where](https://xgamingserver.com/blog/?p=22147)). To give it to somebody, you copy the file. That is the whole trick.
- Three autosaves take turns: the newest writes over the oldest. When you write over one of your own, the old one is kept as a backup.
- With several people [only the host can save](https://steamcommunity.com/app/526870/discussions/0/2577697615750562351), and players have asked for more than that for years.
- What goes wrong there: [two people play on from the same file, and the one who saves last wipes out the other](https://steamcommunity.com/app/526870/discussions/0/2577696996218373998).

## What we have today

- One game, kept in the browser, with one copy of the save before it (`save/save.ts`). Starting again costs you your home.
- **Playing with a friend is not saved at all.** The game says so when you join. How it should be is decided already: the host's save holds the world, and one part for each person, with their own pack and health ([PLAYING_TOGETHER.md](PLAYING_TOGETHER.md)). That comes first, or there is nothing to send.

## What we build

1. **Several games side by side.** Each one with a name, a picture, its day and the hours played. The one there is now becomes the first.
2. **Save points in each of them.** Three autosaves that take turns, and as many of your own as you want. Before one is written over, it is kept as a backup. They need more room than the little store the save lives in today, so they move into the browser's database (IndexedDB). Old saves come along.
3. **The save file.** One button, "Save to this computer", and you get one file, for example `Concrete, day 14.uninvited`, with its picture inside. To play it: drop it on the game or choose it in the menu. Once the game is installed as an app, a double click on it opens the game ([Chrome and Edge can do that](https://developer.chrome.com/docs/capabilities/web-apis/file-handling), Firefox cannot).
4. **Handing a world over.** Both people are in the file. Whoever opens it chooses which of them he is, and the other one walks along as the companion, as always.
   - Each file knows which one it came from. If you both went on from the same evening, the game says so, "He played on from Tuesday, and so did you", and you pick one. It never mixes two, and never writes over one without asking.
5. **The cloud.** The same files, only that nobody has to send them: log in on any computer and your games are there. A shared world has one place where it says who is playing it right now. Needs accounts and a small server, so it comes last, and everything above works without it.
6. **The .exe.** An installed web app (PWA) and an .exe are two different things. The first is the website with its own window and icon. For the .exe the game is packed together with a browser of its own (Electron). [CrossCode was sold on Steam that way, and Vampire Survivors started in the browser too](https://www.summerengine.com/make-great-games/threejs-game-on-steam). There the saves lie in a real folder, and Steam keeps them in its cloud. **The file stays the same in all three,** so somebody in the browser can send his world to somebody with the .exe.

## Rules

- **Time stands still when nobody is playing** (Chris, 1:47 PM). You come back to the same minute, the same place and the same weather, after an hour or after a year.
- A save from the past always loads. One from a newer version says: "Update the game first."
- A file from somebody else is read as data and checked, number by number. A broken one says so and changes nothing.
- No names from the computer, no room code and no address in the file.
- `game/src/net/` belongs to the laptop. So saving a shared world is its job, and the rest can be done here.

## In this order

| | What | When |
|---|---|---|
| 1 | Several games, save points, "Save to this computer" and back in | January |
| 2 | A shared world is saved, with both people in it, and can be handed over | March |
| 3 | The installed app, and a double click on a save | With 1 or 2, small |
| 4 | Cloud | After the demo |
| 5 | The .exe and Steam | 2028 or later, open |
