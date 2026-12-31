# The Last Sinhala Kingdom — අවසන් සිංහල රාජධානිය

A strategy game about the Kingdom of Kandy under Sri Vikrama Rajasinha and the rising that followed, 1798–1818: build the town, feed and please the people, trade by pack-bullock caravan, and hold the hill passes. In English and Sinhala.

ශ්‍රී වික්‍රම රාජසිංහ රජුගේ කාලයේ උඩරට රාජධානිය පිළිබඳ උපක්‍රම ක්‍රීඩාවකි: නගරය ගොඩනගන්න, ජනතාව පෝෂණය කරන්න, තවලම්වලින් වෙළඳාම් කරන්න, කඩවත් රැකගන්න.

## ක්‍රීඩා කරන හැටි (Windows)

1. මේ folder එක පරිගණකයට දමන්න.
2. `PLAY.bat` double-click කරන්න (හෝ `index.html` Chrome / Edge / Firefox වලින් open කරන්න).
3. Install කිරීමක් හෝ internet අවශ්‍ය නැත.

## Run it

Double-click `PLAY.bat`, or open `index.html` in Chrome, Edge or Firefox. Nothing to install, no internet needed.

**GitHub Pages:** put the contents of this folder in its own repository, then *Settings → Pages → Deploy from a branch → main / (root)*.

## What is in it

- **26 chapters** in date order, 1798 to 1818, in five acts, plus Free Rule. Three difficulties. Most chapters come in parts: meet one set of orders and the next arrives.
- **Sudden troubles:** drought (Bodhi puja), a holman or avathara (send the kattadiya, then arrange a thovil), fever (gam-maduwa for Pattini), monsoon flood (cut drains), a wild elephant (drummers and torches). Each has a time limit and a price for ignoring it.
- **Four foods:** rice (paddy), kurakkan (chena), vegetables and jak. A granary keeps a bin for each; click it to see what is in store. Several kinds please the people, and a drought hurts kurakkan and jak far less.
- A town economy: timber, stone, iron, areca, pepper, cardamom; taxes, food ration, rajakariya, temples and the Esala Perahera decide whether people come or leave.
- Trade with Puttalam, Trincomalee, Batticaloa and Colombo: monthly prices, robbers, escorts, roads that close.
- Angampora fighters, ambushes from the forest, thorn barriers, rock traps, sieges of British posts, monsoon rain that spoils muskets, and supply porters whose capture starves an invading garrison.
- Great works: the Paththirippuwa and Kandy Lake.
- A **Timeline** screen, a Book of Leaders, and chiefs at court whose loyalty helps or fails you.
- A 3D world drawn by the game's own WebGL code (hills, water, shadows, night lamps, rain) seen from a fixed strategy-game angle. Men, beasts, buildings, trees and rocks are pictures baked beforehand from the game's own models, with motion for walking, fighting, working and falling. No downloaded models or pictures.
- Its own display font, *Senkadagala*, made by `tools/make_font.py`.
- Autosave every 30 seconds in the browser. A game saved by the earlier nine-chapter version cannot be continued.

**Length:** an automatic player that reacts instantly needs about 420 minutes of game time (at 1× speed) for the 26 chapters. A person will probably take longer, perhaps 8 to 10 hours, but that is an estimate that nobody has measured, and playing at 2× or 3× shortens it.

## Controls

| | |
|---|---|
| Left click | select; place one building (Shift+click to place several; walls and thorn stay in hand) |
| Left drag | select fighters; with no fighters yet, move the view (drag while building walls or thorn to lay a line) |
| Mouse at the screen edge | move the view |
| Right click | move or attack; cancel building |
| WASD / arrows / right drag / minimap | move the view |
| Wheel | zoom |
| Space, 1 2 3 | pause, speed |
| ☰ button (top right) | pause menu: resume, restart, back to the main menu |
| ▤ button | open or shut the side panel (shut at first on a window narrower than 800 px) |
| F, H, Delete, Esc | all fighters, palace, pull down, menu |

## Graphics

One way of drawing: the game's own WebGL2 code, with pre-rendered pictures for men, beasts, buildings and trees, and a finishing pass over the whole frame (colour grade, bloom, haze over the far land). A browser without WebGL2 cannot run the game; it says so on the title screen.

The 2D view and the light 3D mode for old PCs have been removed. Frame time and memory were measured only on a PC with a fast graphics card; the game has not been run on a 2 GB Windows PC.

## History and fiction

Each chapter is marked **History** or **Story**.

- *History* chapters are built round a real incident and carry its date. The battles, numbers, spoken lines and choices are still game design.
- *Story* chapters (the first drought, the night of the holman, the heavy monsoon and others) are invented. Their year only places them in order.
- The random troubles are not history and carry no date.
- Inside a chapter the Sinhala months turn as seasons; the date at the top stays the chapter's own.

Where the sources give only a month or a year, the game shows only that. Where they disagree, note these:

| What | The difference |
|---|---|
| British entry into Senkadagala, 1815 | 10 or 14 February |
| Kandy Lake | completed 1807, or built 1810–1812 |
| Hanwella | 3 September 1803; one source says 1804 |
| Execution of Pilimatalawe | 1811 or 1812 |

The accession date (17 July 1798) and the declaration of war (10 January 1815) each rest on a single source. All of the research used secondary web pages, so check an academic history before quoting the game:
[Kandyan Wars](https://en.wikipedia.org/wiki/Kandyan_Wars),
[Great Rebellion of 1817–18](https://en.wikipedia.org/wiki/Great_Rebellion_of_1817%E2%80%931818),
[Sri Vikrama Rajasinha](https://en.wikipedia.org/wiki/Sri_Vikrama_Rajasinha),
[Keppetipola](https://en.wikipedia.org/wiki/Keppetipola_Disawe),
[Kandyan Convention](https://en.wikipedia.org/wiki/Kandyan_Convention),
[Kandy Lake](https://en.wikipedia.org/wiki/Kandy_Lake),
[Hanwella Fort](https://en.wikipedia.org/wiki/Hanwella_Fort),
[Ehelepola](https://en.wikipedia.org/wiki/Ehelepola_Nilame),
[the 1803 conquest](https://www.napoleon-series.org/military-information/battles-and-campaigns/the-british-conquest-of-ceylon-and-the-massacre-at-kandy-1803/),
[AmazingLanka](https://amazinglanka.com/wp/sri-wickrama-rajasinghe/),
[FIBIwiki](http://wiki.fibis.org/w/1st_Kandyan_War).

- Some things are disputed and the game says so: the flag story of Wariyapola Sumangala, how the 1803 garrison's end is told, and whether a formal ban on Angampora was issued.
- Keppetipola's presence in the chapters before 1817 is imagined.
- The execution of Ehelepola's family is told briefly and is never a player's choice.
- The Sinhala text has not been checked by a native-speaking editor.

## Files

`js/sim.js` holds the rules (no page code), `js/missions.js` and `js/missions2.js` the campaign, leaders and timeline, `js/omens.js` the sudden troubles, `js/gl.js`, `js/models3d.js` and `js/view3d.js` the view of the land (`js/post.js` the finishing pass, `js/render.js` the minimap and portraits), `js/sprites.js` and `js/motion.js` the pictures and movements (baked into `sprites/` by `tools/sprites`), `js/ui.js` and `js/i18n.js` the screens and both languages.

Check that every chapter can still be won after changing the rules:

```
node tools/bot.js
node tools/bot.js 4 hard
```

Re-bake the pictures after changing a model in `tools/sprites` or `js/models3d.js` (needs Google Chrome). Name the packs to bake only those:

```
node tools/sprites/make.js
node tools/sprites/make.js b_palace n_flora
```

## Fonts

*Senkadagala* was drawn for this game. The Sinhala text uses a subset of Noto Serif Sinhala, under the SIL Open Font License (`fonts/OFL.txt`).
