

[![Dungeonomicon trailer: battles with spell light, painted world maps, the player portal, Battlegrounds, Adventurers](.github/preview.webp)](.github/trailer.mp4)

*[Watch the full trailer (40 s)](.github/trailer.mp4)*

# tool_dungeonomicon
A Dungeon Master's table for D&D 5e on your own PC: characters with a full rules engine, battle maps with spell light
and shadows, painted world maps, a player portal in your players' browsers, Battlegrounds (duels and arenas),
Adventurers (one shared world for many groups), music and sound, and a Discord bot.

**[Download the newest release](../../releases/latest)** - one zip, unzip it, run `App.exe`.

Everything began when I wanted to steer some background music to my players.
Then I kept adding more and more into it recently. It evolved into something actually useful. So I'm sharing it with you guys and gals.

I hope it's useful for you too!

Below this, you will find a guide prepared by AI, however feel free to come and ask stuff on Discord directly to me. Take care!


---

# Dungeonomicon guide

Dungeonomicon is a Dungeon Master desktop app for D&D 5e (2014 rules). It covers characters with a full rules engine,
battles on a map, painted world maps with travel, a rules library with your own homebrew, a creature generator, dice,
background music and sound, a player portal in the browser, and a Discord bot. It all runs on your own PC.

Three programs share one folder:

* **`App.exe`** - the campaign editor: your party, battles, world map, library, audio and player portal.
* **`Battlegrounds.exe`** - duels, skirmishes and the arena, apart from your campaign.
* **`Adventurers.exe`** - one shared world for many groups: accounts, quests, towns, shops and fights in the browser.

## Getting started

1. Download **Dungeonomicon-vX.zip** from [Releases](../../releases) (Windows 10/11, 64-bit): the one marked
   *Latest* is the LTS (stable) release, the newest *Pre-release* is Cutting Edge. It is **one zip with everything**:
   the three programs, the updater and all the modules (books, tokens, art, sounds). You don't need the other files
   of the release.
2. Unzip it anywhere you can write to, for example your desktop or Documents (not Program Files). Unzip it first:
   running `App.exe` from inside the zip window doesn't work.
3. Open the `Dungeonomicon` folder and double-click **`App.exe`** (the campaign editor), **`Battlegrounds.exe`**
   (duels, skirmishes and arenas) or **`Adventurers.exe`** (one shared world for many groups). Nothing needs
   installing.

On its first start the program fetches whatever its folder is missing, on its own: a module the folder lacks (for
example after you got the program some other way than the release zip; the loading window shows the download), and
`cloudflared`, the small Cloudflare program that gives the player portal its public link. Windows may warn about an
unknown publisher the first time: choose **More info ▸ Run anyway**.

To get the newest build later, double-click **`Update.exe`** in the same folder (no need to close the apps first) and pick
**LTS** (the stable release) or **Cutting Edge** (the newest build); you can switch between them any time. It downloads only
the files that changed, closes the apps if they are running, and starts them again. Your
modules and everything you saved are left alone.

A loading window shows while the rules library loads, then the editor opens. **Help ▸ Getting started** walks you
through the first steps, and **F1** lists the keyboard shortcuts.

Your characters, settings (including a Discord bot token), layouts, logs and backups are saved in
`Documents\Dungeonomicon`, never in the program folder. You can delete or replace the program folder, for example
with a new version, without losing anything.

## The rules content and modules

The program comes with the **System Reference Document 5.1** (the free 5e rules, CC BY 4.0): 12 classes with one
subclass each, 9 races, 319 spells, 322 creatures and about 1,000 items.

Other content comes as **modules**: `.dmmod` files that hold books, creatures, pictures, sounds or portraits.

* The release zip comes with every module already in the **`modules`** folder next to `App.exe`. Put other `.dmmod`
  files there too; their books show up in **Settings ▸ Sourcebooks** at once, even while the app is running.
* The asset modules (action icons, item sprites, map props, table sounds and world map art) are needed for the
  program to look and sound right: when one is missing, the program downloads it again on its next start. The book
  modules are yours to keep or take out.
* Take a file out and its content goes with it. A character keeps what it already has, and shows the missing book
  by name.
* **Settings ▸ Installations** lists your modules. From there you can switch them off, remove them, export them, or
  turn one of your own homebrew rulebooks into a module to share.
* Only the books ticked in **Settings ▸ Sourcebooks** are offered anywhere in the app.
* The `modules` folder travels with the program: zip the whole `Dungeonomicon` folder and give it to a friend, and
  it starts on their PC with the same modules.

## The editor

Every tool is a window you can dock anywhere: beside another window, as a tab, floating on a second screen, or
pinned to a side bar.

* **Window** menu: open any window. The main ones are **Battle map**, **Party**, **Library**, **Audio** and
  **Inspector**.
* **Layout** menu: ready-made layouts (*Game night*, *Battle*, *Characters*, *Prep*, *Sound*) and your own saved
  ones. The layout you close the app with comes back next time.
* **Inspector**: shows whatever you picked last, such as a monster, item, spell, rules entry, a character's full
  sheet, or the battle map's selection. Type in its search line to look anything up.
* **Enter** (when you're not typing in a box): opens the log, chat and dice. Type to talk to the table, `2d6+3` or
  `d20 adv` to roll, or `/help` for the text commands. Esc closes it.
* **Settings ▸ Language**: choose the interface language.

## Characters

Characters follow the 2014 Player's Handbook rules, with every number worked out for you.

* **Creation wizard**: race and subrace, ability scores (standard array, 27-point buy, or 4d6 drop lowest),
  background, class with all its level 1 choices, and starting equipment or gold.
* **Levelling from 1 to 20**: hit points, subclass, ability score improvements or feats, spells, and every class
  choice. Use XP, or switch a character to milestone levelling.
* **Multiclassing**, with prerequisites, limited proficiencies and the multiclass spell slot table.
* **Everything derived**: saves, skills, passive Perception, initiative, AC, attack and damage numbers, spell DC and
  carrying capacity.
* **Items**: equipping, attunement (up to 3 items), magic item effects applied automatically, and coins with change.
* **Spells**: slots, upcasting, concentration, rituals, and prepared and always-prepared spells.
* **At the table**: damage and healing with temporary HP, death saves, short and long rests, hit dice, conditions,
  exhaustion, inspiration, and class resources such as Rage, Ki and Channel Divinity.

The **Party** window holds your players and their characters, who is playing this session, the team inventory and
team notes.

## Running a fight

1. Open the **Battle map** in **✏ Edit** mode. Drag creatures in from the drawer or the Library, draw walls, and drop
   props such as doors, stairs, windows and chests. Right-click a prop to pin it to the quick bar above the map.
2. **Add players…** in the initiative order puts this session's characters in with one click.
3. **💾 Encounters** saves the setup, so you can load it when the party gets there.
4. **▶ Start battle** switches to **▶ Play**. The creature whose turn it is gets an action bar: aim on the map and
   click to walk. Double-click any token to act for it instead, for a reaction or a legendary action.
5. Right-click a token or a row in the initiative order to deal damage of a type (resistances apply), apply
   conditions with a duration or a repeated save, change hit points, duplicate or remove. Select several rows with
   Ctrl or Shift to affect them all at once.

Shortcuts: **Ctrl+Space** ends the turn, **Ctrl+Z** undoes the last change, **Ctrl+E** switches between Edit and
Play, and **D** and **H** damage or heal the selected token.

**The look of a fight:** spells light the map and walls cast shadows, area spells show the tiles they will cover
before you cast, and thrown weapons land where they fall. Start from a **premade battle map**, paint the ground with
textures (grass, stone, sand, water...) and drop painted props.

**Drawing on the map:** ✏ draw turns rough strokes into straight walls along the grid (a stroke that ends near its
start becomes a room), 〰 draws free lines such as rivers and paths, and 🧽 erases. Map symbols (doors, secret doors,
stairs, traps, chests, pillars, fire, water, trees...) can be dragged onto a tile. With ✋ select, drag a symbol to
move it; **R** rotates it and **Del** removes it.

## The world map

The **World map** is a painted map of your campaign: land and sea, mountains, forests, roads, rivers and cliffs, towns
and castles as painted or pen-and-ink stamps, labels and your own notes. Travel takes days: move the party along a
route and the calendar follows. Players see the parts you reveal on their page.

The **Atlas** stamps take their grass, leaves, snow and roof colours from the land they stand on and the map's look. With
✋ **Move**: Shift+click picks several things, Alt+drag copies, the handles size and turn, **H** flips, **Del** removes,
and the wheel zooms. Players drag, pinch or scroll the map on their page; a tap on a named place shows how far it is
from the party.

## The Library

The Library holds all the monsters, items, spells and rules entries from the books you have switched on, plus your
own homebrew. The **Creature workshop** and **Item workshop** let you make your own. The monster and item searches
can filter by almost anything, and they understand a short search syntax, for example `type:undead`, `cr:>=5`,
`cr:1/2-4`, `-env:forest`, `rarity:rare`, `cost:<=50`, `"exact phrase"` and `-excluded`.

## Player portal: the battle map in your players' browsers

The 🌐 button on the toolbar opens **Party ▸ Player portal**.

1. The player portal needs **cloudflared**, one program from Cloudflare's official releases (about 60 MB, saved to
   `Documents\Dungeonomicon\tools`). The program downloads it by itself on its first start (or press **Download
   cloudflared**). Its signature is checked, and nothing is installed.
2. Press **Share with players** (the program shares at start already). A free Cloudflare tunnel gives the page a public `https://….trycloudflare.com`
   address. There's no router setup and no open ports, and your IP stays hidden. The address changes each time you
   start sharing.
3. Every player who owns a character gets a **personal link** that logs them in. Copy it, or have the Discord bot
   send everyone their link. **New link** makes a player's old link stop working.

Players see the live battle map and initiative (enemy HP is shown in words unless you reveal it), their own character
sheet, and the table chat with every roll. They can roll checks, saves, attacks, damage, spells, initiative and death
saves. On their turn they can attack or cast on the target they pick and move their own token; you can switch both
off.

Players without Discord can be added as **manual** players, with just a name. Copy their link and send it yourself.

**This PC only** runs the page without a public address. Stopping sharing, or closing the app, takes the address
down.

## Battlegrounds: duels, skirmishes and the arena (`Battlegrounds.exe`)

Players can also fight as their own campaign characters when you allow it.

Next to `App.exe` is a second program, **`Battlegrounds.exe`**: fights for fun, apart from your campaign. It uses the
same `modules` folder but keeps everything else apart: its own settings, players, layouts and logs in
`Documents\Dungeonomicon Battlegrounds`, and its own player portal with its own links (port 8810, so both programs can
run at once). Your players' campaign characters never appear in it.

* Add your players in the **Players** window and share the portal: each player gets a Battlegrounds link.
* Make lobbies in the Battlegrounds window: a **Duel** (players against each other, teams 1-9 or free-for-all), a
  **Skirmish** (one battle against what you generate or set up by hand) or an **Arena** (players build a level 1 hero
  with point buy, then fight an encounter per level; each win is a level, a level-up panel on their page, and maybe a
  trophy in the arena's own team inventory). Players join as fighters or watch.
* **Prepare battle** puts everyone on the map with the opposition (easy to deadly; monsters, NPC heroes or both). Add,
  remove or change anything, then **Confirm and start**. Enemies play their own turns unless you untick Autoplay.
* Every battle - in both programs - is recorded as a replay while **Record battles** is ticked. The Replays page lists
  them with who fought; **Watch** plays one for everyone at 0.25x-8x, **Fight again** sets it up to be fought anew.

## Adventurers: one shared world (`Adventurers.exe`)

A third program for a persistent world shared by many groups. Players make an account on the portal page, build a
character with point buy, join or found a group and set off on a painted map: quests, towns with shops and selling,
camping and rests, routes and a next step that always says what to do. Fights play out on the battle map in the
browser, with spoils and level-ups. It keeps its own data in `Documents\Dungeonomicon Adventurers`.

## Looks and languages

**Settings ▸ Look** picks a palette (Parchment, Sea Chart, Ashen Stone, Elven Sage, Feywild Rose), each
light or a real dark mode; the player portal follows it. **Settings ▸ Language** picks the interface language.

## Discord bot (optional)

The bot gives your players interactive character sheets and slash commands in Discord, and plays the app's music and
sounds in a voice channel.

1. Create a bot in the [Discord Developer Portal](https://discord.com/developers/applications): **New Application ▸
   Bot**, then copy its **token**.
2. Under **Bot ▸ Privileged Gateway Intents**, switch on **Server Members Intent** so the app can list every member of
   your server. The bot still works without it, but then it only lists members it has seen.
3. Invite the bot to your server (**OAuth2 ▸ URL Generator**, with the `bot` and `applications.commands` scopes).
4. In Dungeonomicon, open **Window ▸ Discord**, paste the token and press **Start**. Pick your server in the toolbar,
   then its voice channel and a log channel.

In Discord, **`/sheet`** opens a character sheet that only that player can see, with buttons for checks and saves,
attacks, inventory, spells and rests. Every roll is made for you and also posted to the log channel. There are over 30
slash commands, such as `/check`, `/save`, `/attack`, `/cast`, `/rest`, `/hp`, `/inventory` and `/roll`; run `/help`
for the full list. You create characters in the app, and players claim theirs with `/assigncharacter`.

## Audio

The **Audio** window plays background music, ambient loops and sound effects, either on your PC or through the
Discord bot in your voice channel. The sounds come from the asset modules in the `modules` folder.

## Questions and problems

Ask me directly on Discord. If something goes wrong, the app's log is in `Documents\Dungeonomicon\logs\app.log`;
please send it along.

