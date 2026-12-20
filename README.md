# PBXL encoder guide

This guide is for the people who update the Palawan Beyblade X League website. You don't need to know how to code. All the results live in small text files in the `data` folder, and you edit them on the GitHub website. The site works out points, rankings and stats by itself.

**Site:** https://boyiii2408.github.io/pbxl/
**Repository:** https://github.com/Boyiii2408/pbxl

## Contents

1. [After every event: checklist](#after-every-event-checklist)
2. [Add a new week](#1-add-a-new-week)
3. [Upload highlight photos](#2-upload-highlight-photos)
4. [Add a blader, edit a bio, add parts](#3-add-a-blader-edit-a-bio-add-parts)
5. [Change point values or tiebreakers](#4-change-point-values-or-tiebreakers)
6. [Announce the end of the season](#5-announce-the-end-of-the-season)
7. [Run the playoffs](#6-run-the-playoffs)
8. [Open the check page after every update](#7-open-the-check-page-after-every-update)
9. [Undo a mistake](#8-undo-a-mistake)
10. [One person per week](#9-one-person-per-week)
11. [Writing JSON without mistakes](#writing-json-without-mistakes)
12. [Clear the sample data before Season 1](#clear-the-sample-data-before-season-1)
13. [Preview the site on your computer](#preview-the-site-on-your-computer)
14. [Put the site online with GitHub Pages](#put-the-site-online-with-github-pages)

---

## After every event: checklist

1. Check with the other encoder who is doing this week ([section 9](#9-one-person-per-week)).
2. Add the week file ([section 1](#1-add-a-new-week)).
3. Add the week number to `data/settings.json`.
4. Upload the photos, if any ([section 2](#2-upload-highlight-photos)).
5. Add any new bladers or parts ([section 3](#3-add-a-blader-edit-a-bio-add-parts)).
6. Open `check.html` on the site and fix anything it lists ([section 7](#7-open-the-check-page-after-every-update)).

Changes can take a few minutes to appear on the site. If you still see old results, wait 5 minutes and reload.

---

## 1. Add a new week

Each event has its own file: `data/weeks/week-01.json`, `week-02.json`, and so on. Always use two digits: `week-04.json`, not `week-4.json`.

### Copy last week's file

1. On GitHub, open the `data/weeks` folder and click last week's file, for example `week-03.json`.
2. Click the **Copy raw file** button (two overlapping squares, above the file on the right).
3. Go back to the `data/weeks` folder. Click **Add file**, then **Create new file**.
4. Name the file `week-04.json`, using the new week's number.
5. Paste what you copied into the big text box.

### Change the details

Replace last week's information with this week's:

```json
{
  "week": 4,
  "date": "2027-01-24",
  "venue": "SM City Puerto Princesa, The Event Center",
  "topCutSize": 8,
  "challongeUrl": "https://challonge.com/abc123",
  "albumUrl": "https://www.facebook.com/...",
  "photos": ["photos/week-04/podium.webp"],
  "results": [
    { "alias": "Kai", "result": "1st", "swissKing": true },
    { "alias": "Rin", "result": "2nd", "swissKing": false },
    { "alias": "Jun", "result": "3rd", "swissKing": false },
    { "alias": "Leo", "result": "topCut", "swissKing": false },
    { "alias": "Max", "result": "participated", "swissKing": false }
  ],
  "decks": [
    {
      "owner": "Kai",
      "placements": ["1st", "swissKing"],
      "beys": [
        { "blade": "Wizard Rod", "ratchet": "9-60", "bit": "Ball" },
        { "blade": "Phoenix Wing", "ratchet": "3-60", "bit": "Rush" },
        { "blade": "Dran Buster", "ratchet": "1-60", "bit": "Low Flat" }
      ]
    }
  ]
}
```

What each line means:

| Field | What to write |
|---|---|
| `week` | The week number, without quote marks. Must match the file name. |
| `date` | The event date as year-month-day, for example `"2027-01-24"`. |
| `venue` | Where the event was held. |
| `topCutSize` | How many bladers made the top cut, for example `8` or `16`. |
| `challongeUrl` | The plain Challonge link, like `"https://challonge.com/abc123"`. Copy it from the browser's address bar, not from Messenger, which adds extra text to links. Write `null` if there is none. |
| `albumUrl` | The link to the Facebook album, or `null`. |
| `photos` | The highlight photos ([section 2](#2-upload-highlight-photos)), or `[]` for none. |
| `results` | One line for **everyone** who attended. |
| `decks` | The decks of 1st, 2nd, 3rd and the Swiss King. |

**Results.** Each blader appears **once**, with their **best** result of the week:

| `result` | Meaning |
|---|---|
| `"1st"` | Won the event |
| `"2nd"` | Runner-up |
| `"3rd"` | Won the 3rd place match |
| `"topCut"` | Made the top cut, **including 4th place** |
| `"participated"` | Played the Swiss rounds only |

`"swissKing": true` goes on the one blader with the best Swiss record. Everyone else gets `false`. Spell aliases exactly as they are in `data/bladers.json`, including capital letters: `Kai` and `kai` count as two different bladers.

**Decks.** Record up to 4 decks: 1st, 2nd, 3rd and the Swiss King. If the Swiss King also placed, write **one** deck with both placements, like Kai's above. Each deck has exactly 3 beys, and part names must match `data/parts.json`. Write a Custom Line (CX) blade as one name.

### Save it, then list the week

1. Click **Commit changes...**, write a short message like `Add week 4`, and click **Commit changes**.
2. Open `data/settings.json` and click the pencil icon (**Edit this file**).
3. Add the new number to `weeks`: `"weeks": [1, 2, 3]` becomes `"weeks": [1, 2, 3, 4]`.
4. Commit the change.

The site only shows weeks that are listed in `weeks`. Websites can't look inside a folder, so this list tells the site which files to load.

---

## 2. Upload highlight photos

### Make the photos small first

Big photos make the site slow on phones at the venue. For each photo:

1. Go to https://squoosh.app and drop the photo in.
2. On the right, set the format to **WebP** and quality to about **75**.
3. Turn on **Resize** and set the width to **1600** or less.
4. Download it. Aim for under 300 KB per photo.

Name files with lowercase letters, numbers and dashes only, for example `podium.webp` or `finals-1.webp`.

### Upload them

GitHub can't upload into a folder that doesn't exist yet, so make the folder first:

1. Open the `photos` folder. Click **Add file**, then **Create new file**.
2. Type `week-04/.gitkeep` as the name. Typing the `/` turns `week-04` into a folder. Leave the file empty and commit.
3. Open the new `photos/week-04` folder. Click **Add file**, then **Upload files**, drag the photos in, and commit.

Then list them in the week file, in the order you want them shown:

```json
"photos": ["photos/week-04/podium.webp", "photos/week-04/finals-1.webp"],
```

---

## 3. Add a blader, edit a bio, add parts

### Add a new blader

Open `data/bladers.json` and add a line for them. Every line except the last ends with a comma:

```json
[
  { "alias": "Kai", "photo": null, "bio": "Attack player who launches hard every round." },
  { "alias": "Rin", "photo": "photos/bladers/rin.webp", "bio": "Patient stamina player." }
]
```

- `alias`: the name shown on the site. Use aliases only, never real names.
- `photo`: `null` shows the default picture. For a real photo, use a square WebP image in `photos/bladers/` (upload it as in [section 2](#2-upload-highlight-photos)) and write its path.
- `bio`: a sentence or two about them.

A blader gets a profile page once they appear in a week's results.

### Edit a bio

Open `data/bladers.json`, click the pencil icon, change the text between the quote marks after `"bio":`, and commit.

### Add new parts

Open `data/parts.json` and add the name to the right list: `blades`, `ratchets` or `bits`. Keep the quote marks and commas:

```json
"bits": ["Ball", "Elevate", "Flat", "Gear Ball"]
```

---

## 4. Change point values or tiebreakers

Open `data/settings.json`:

```json
"points": {
  "first": 10,
  "second": 7,
  "third": 5,
  "topCut": 3,
  "participated": 1,
  "swissKingBonus": 5
},
```

Change any number and commit. Every past week is recalculated automatically, and the Rules and Rankings pages show the new values.

To change the order of the tiebreakers, reorder this list. The first one is tried first:

```json
"tiebreakers": ["mostFirst", "mostSwissKing", "mostSecond", "mostThird", "mostTopCut"],
```

Only these five names work. If bladers are still tied after all of them, they are ranked alphabetically.

---

## 5. Announce the end of the season

In `data/settings.json`, change `null` to the last week's number, without quote marks:

```json
"seasonEndWeek": 12,
```

The home page then counts down ("Final 3 weeks, season ends Week 12"), and the Rules page shows the end week. To go back to "Season end TBA", set it to `null` again.

---

## 6. Run the playoffs

After the last week, the top 16 in the rankings play the playoffs. Everything is in `data/playoffs.json`.

### Turn the playoffs on

Change `"active": false` to `"active": true` and commit. The bracket appears on the Playoffs page.

Leave `"seeds": []` empty to seed bladers in their final ranking order. To set the seeds yourself, list all 16 aliases, seed 1 first.

### Record results

You only write who won and the score. The site works out who plays whom: 1 v 16, 8 v 9, 5 v 12, 4 v 13, 6 v 11, 3 v 14, 7 v 10 and 2 v 15, then the winners of neighbouring matches.

Results go **in that same order**: the first line is always 1 v 16, the second 8 v 9, and so on.

**Round of 16 (twice-to-beat).** Seeds 1 to 8 only need to win once. If they win Match 1, write only Match 1. If they lose Match 1, add Match 2:

```json
"roundOf16": [
  { "match1": { "winner": "Kai", "score": "4-1" } },
  { "match1": { "winner": "Max", "score": "4-3" }, "match2": { "winner": "Echo", "score": "4-2" } }
],
```

Here Kai (seed 1) won Match 1, so it's over. Max (seed 9) beat Echo (seed 8) in Match 1, so Match 2 was played, and Echo won it.

**Quarterfinals, Semifinals and Final.** One match each, in bracket order:

```json
"quarterfinals": [
  { "winner": "Kai", "score": "4-3" },
  { "winner": "Nova", "score": "4-2" }
],
```

Add each result as the match ends. Unplayed matches show "To be decided". When the final has a winner, the champion appears at the top of the page.

---

## 7. Open the check page after every update

The check page reads every data file and lists mistakes. It isn't in the menu. Open it by adding `check.html` to the site address:

https://boyiii2408.github.io/pbxl/check.html

- **Problems** (red): these show wrong results on the site. Fix them.
- **Warnings**: might be fine, but are worth a second look, for example a deck that wasn't recorded.
- **No problems found**: you're done.

It catches misspelled aliases and parts, the same blader twice in a week, two 1st places, decks that don't match the results, decks with repeated parts, missing photos, weeks you forgot to list in `settings.json`, and broken JSON.

---

## 8. Undo a mistake

GitHub keeps every saved version of every file, so nothing is ever lost.

### Fix one file

1. Open the file on GitHub and click **History** (top right, with a clock icon).
2. Find the last version that was right, and click its message.
3. Click the **...** button next to the file name, then **View file**.
4. Click **Copy raw file**.
5. Open the current version of the file, click the pencil icon, select everything, paste, and commit with a message like `Undo week 4 mistake`.

### If the whole site looks broken

Usually one file has broken JSON. Open the check page: it names the file. Fix it, or put back its previous version as above.

---

## 9. One person per week

If two people edit the same file at the same time, one person's changes can overwrite the other's.

- Agree in your group chat who is doing each week **before** starting.
- Only that person edits that week's file and adds the number to `settings.json`.
- Reload the GitHub page right before you click the pencil icon, so you edit the newest version.
- Say in the chat when you're done.

---

## Writing JSON without mistakes

Most problems come from punctuation:

- Text goes in straight double quotes: `"Kai"`. Not single quotes, and not curly quotes from a phone keyboard.
- Numbers, `true`, `false` and `null` have **no** quote marks: `"week": 4`, `"swissKing": true`.
- Lines in a list end with a comma, **except the last one**.
- Every `{` needs a `}`, and every `[` needs a `]`.
- Don't remove a field. If there's nothing to write, use `null` for a link or `[]` for a list.

The check page tells you which file has a mistake. To find the exact line, paste the file into https://jsonlint.com.

---

## Clear the sample data before Season 1

The site comes with 3 made-up weeks, 18 made-up bladers and a sample playoff bracket, so every page can be previewed. Before the first real event:

1. Delete `week-01.json`, `week-02.json` and `week-03.json` in `data/weeks/`. To delete a file, open it, click **...** at the top right, then **Delete file**.
2. In `data/settings.json`, change `"weeks": [1, 2, 3]` to `"weeks": []`.
3. In `data/bladers.json`, replace the sample bladers with the real ones.
4. In `data/parts.json`, check the part names and add any that are missing. These are real parts, so you can keep them.
5. Replace everything in `data/playoffs.json` with this:

```json
{
  "active": false,
  "seeds": [],
  "rounds": { "roundOf16": [], "quarterfinals": [], "semifinals": [], "final": [] }
}
```

To preview the sample playoff bracket before then, change `"active": false` to `"active": true` in `data/playoffs.json`.

Week 3 of the sample data uses the image `assets/beys.jpg` as stand-in photos. That image is also used by the site's design, so don't delete it.

---

## Preview the site on your computer

Use this when changing the design or code, to see changes before putting them online.

1. Open this folder in VS Code.
2. Install the **Live Server** extension (by Ritwick Dey).
3. Right-click `index.html` and choose **Open with Live Server**.

The page reloads each time you save a file. Double-clicking an HTML file to open it won't work, because browsers block pages opened that way from loading the data files.

---

## Put the site online with GitHub Pages

GitHub Pages hosts the site for free, straight from the repository. You only do this once.

### 1. Create the repository

1. Sign in to GitHub as **Boyiii2408**. Click **+** at the top right, then **New repository**.
2. Name it `pbxl` and choose **Public**. Free accounts need a public repository for GitHub Pages.
3. Click **Create repository**.

### 2. Upload the site

1. On the new repository's page, click **uploading an existing file**.
2. Drag in everything from the project folder: `index.html`, the other `.html` files, `README.md`, and the `assets`, `css`, `data`, `js` and `photos` folders. Leave out `PBXL-claude-code-prompt.md`, which visitors don't need.
3. Commit the upload.

### 3. Turn on GitHub Pages

1. In the repository, click **Settings**, then **Pages** in the left menu.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
3. Set **Branch** to **main** and the folder to **/ (root)**. Click **Save**.
4. After a minute or two, the page shows a **Visit site** button. The address is https://boyiii2408.github.io/pbxl/.

After that, every commit updates the site within a few minutes.

### Using your own domain later

The site uses relative links, so it also works on a custom domain like `pbxl.ph`. Add the domain under **Settings**, then **Pages**, then **Custom domain**, and follow GitHub's instructions for your domain provider.
