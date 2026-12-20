/* check.js
   The data checker on check.html, for encoders. It reads every data file and
   lists mistakes, so they can be fixed before visitors see wrong results.

   Problems   will show wrong results on the site. Fix these.
   Warnings   might be fine, but are worth a second look.
*/

const PLACEMENT_NAMES = ["1st", "2nd", "3rd", "swissKing"];
const PLACEMENT_LABELS = { "1st": "1st place", "2nd": "2nd place", "3rd": "3rd place", swissKing: "Swiss King" };

// Collects what the checks find. Each item is { file, text }.
const report = { problems: [], warnings: [] };

function problem(file, text) { report.problems.push({ file, text }); }
function warning(file, text) { report.warnings.push({ file, text }); }

// Loads a file, or reports why it could not be loaded and returns null.
async function tryLoad(path) {
  try {
    return await loadJson(path);
  } catch (error) {
    problem(path, error.message);
    return null;
  }
}

// True if a file exists. HEAD asks for the file's details without
// downloading it, which is faster for photos.
async function fileExists(path) {
  try {
    const response = await fetch(path, { method: "HEAD", cache: "no-cache" });
    return response.ok;
  } catch (error) {
    return false;
  }
}

// Returns the items that appear more than once in a list.
function findRepeats(list) {
  const seen = new Set();
  const repeats = new Set();
  for (const item of list) {
    if (seen.has(item)) repeats.add(item);
    seen.add(item);
  }
  return Array.from(repeats);
}


/* 1. SETTINGS, BLADERS AND PARTS
   ========================================================================== */

function checkSettings(settings) {
  const file = "data/settings.json";

  if (!Array.isArray(settings.weeks)) {
    problem(file, `"weeks" must be a list of numbers, like [1, 2, 3].`);
  } else {
    for (const week of findRepeats(settings.weeks)) {
      problem(file, `Week ${week} is listed more than once in "weeks".`);
    }
  }

  for (const key of ["first", "second", "third", "topCut", "participated", "swissKingBonus"]) {
    if (typeof settings.points?.[key] !== "number") {
      problem(file, `"points" needs a number for "${key}".`);
    }
  }

  for (const name of settings.tiebreakers || []) {
    if (!(name in TIEBREAKER_COUNTS)) {
      problem(file, `"${name}" is not a tiebreaker the site knows. Use: ${Object.keys(TIEBREAKER_COUNTS).join(", ")}.`);
    }
  }

  if (settings.seasonEndWeek !== null && typeof settings.seasonEndWeek !== "number") {
    problem(file, `"seasonEndWeek" must be null or a week number, without quote marks.`);
  }
}

async function checkBladers(bladers) {
  const file = "data/bladers.json";
  const aliases = bladers.map(function (blader) { return blader.alias; });

  for (const alias of findRepeats(aliases)) {
    problem(file, `"${alias}" is listed more than once.`);
  }

  // "Kai" and "kai" are two different bladers to the site.
  const lowerCase = aliases.map(function (alias) { return String(alias).toLowerCase(); });
  for (const alias of findRepeats(lowerCase)) {
    if (!findRepeats(aliases).some(function (item) { return item.toLowerCase() === alias; })) {
      warning(file, `Two bladers differ only in capital letters: "${alias}". Is that the same person?`);
    }
  }

  for (const blader of bladers) {
    if (blader.photo && !(await fileExists(blader.photo))) {
      warning(file, `The photo for ${blader.alias} was not found at "${blader.photo}".`);
    }
  }
}

function checkParts(parts) {
  const file = "data/parts.json";
  for (const type of ["blades", "ratchets", "bits"]) {
    if (!Array.isArray(parts[type])) {
      problem(file, `"${type}" must be a list of names.`);
      continue;
    }
    for (const name of findRepeats(parts[type])) {
      warning(file, `"${name}" is listed more than once in ${type}.`);
    }
  }
}


/* 2. WEEK FILES
   ========================================================================== */

async function checkWeek(week, number, known) {
  const file = getWeekPath(number);

  if (week.week !== number) {
    problem(file, `"week" says ${week.week}, but this is the file for Week ${number}.`);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(week.date)) {
    problem(file, `"date" must look like 2027-01-17 (year-month-day).`);
  }
  if (!Array.isArray(week.results) || week.results.length === 0) {
    problem(file, `"results" is empty, so nobody gets points for this week.`);
    return;
  }

  // Results
  for (const entry of week.results) {
    if (known.aliases && !known.aliases.has(entry.alias)) {
      problem(file, `"${entry.alias}" is not in bladers.json. Check the spelling, or add them to bladers.json.`);
    }
    if (!(entry.result in RESULT_TYPES)) {
      problem(file, `${entry.alias} has the result "${entry.result}". Use one of: ${Object.keys(RESULT_TYPES).join(", ")}.`);
    }
    if (typeof entry.swissKing !== "boolean") {
      problem(file, `${entry.alias}: "swissKing" must be true or false, without quote marks.`);
    }
  }

  for (const alias of findRepeats(week.results.map(function (entry) { return entry.alias; }))) {
    problem(file, `${alias} is in the results more than once, so they get points twice.`);
  }

  // Exactly one of each placement
  const holders = {};
  for (const placement of PLACEMENT_NAMES) {
    holders[placement] = week.results.filter(function (entry) {
      return placement === "swissKing" ? entry.swissKing === true : entry.result === placement;
    });
    const label = PLACEMENT_LABELS[placement];
    if (holders[placement].length > 1) {
      problem(file, `There is more than one ${label}: ${holders[placement].map(function (entry) { return entry.alias; }).join(", ")}.`);
    } else if (holders[placement].length === 0) {
      warning(file, `Nobody has ${label}.`);
    }
  }

  const madeTopCut = week.results.filter(function (entry) {
    return entry.result in RESULT_TYPES && entry.result !== "participated";
  }).length;
  if (madeTopCut !== week.topCutSize) {
    warning(file, `"topCutSize" is ${week.topCutSize}, but ${madeTopCut} bladers have 1st, 2nd, 3rd or topCut.`);
  }

  // Decks
  const decks = week.decks || [];
  for (const owner of findRepeats(decks.map(function (deck) { return deck.owner; }))) {
    problem(file, `${owner} has more than one deck. Put all their placements in one deck.`);
  }

  for (const deck of decks) {
    const entry = week.results.find(function (item) { return item.alias === deck.owner; });

    if (!entry) {
      problem(file, `The deck owner "${deck.owner}" is not in this week's results.`);
    }

    for (const placement of deck.placements || []) {
      if (!PLACEMENT_NAMES.includes(placement)) {
        problem(file, `${deck.owner}'s deck has the placement "${placement}". Use one of: ${PLACEMENT_NAMES.join(", ")}.`);
      } else if (entry) {
        const matches = placement === "swissKing" ? entry.swissKing === true : entry.result === placement;
        if (!matches) {
          problem(file, `${deck.owner}'s deck says ${PLACEMENT_LABELS[placement]}, but the results don't.`);
        }
      }
    }

    if (!Array.isArray(deck.beys) || deck.beys.length !== 3) {
      problem(file, `${deck.owner}'s deck must have exactly 3 beys.`);
      continue;
    }

    for (const [field, list] of [["blade", "blades"], ["ratchet", "ratchets"], ["bit", "bits"]]) {
      const names = deck.beys.map(function (bey) { return bey[field]; });

      if (known.parts?.[list]) {
        for (const name of names) {
          if (!known.parts[list].includes(name)) {
            problem(file, `${deck.owner}'s deck: "${name}" is not in the ${list} in parts.json. Check the spelling, or add it.`);
          }
        }
      }
      for (const name of findRepeats(names)) {
        problem(file, `${deck.owner}'s deck uses the ${field} "${name}" twice. Parts may not repeat in a deck.`);
      }
    }
  }

  // Every placement should have its deck recorded.
  for (const placement of PLACEMENT_NAMES) {
    for (const entry of holders[placement]) {
      const hasDeck = decks.some(function (deck) {
        return deck.owner === entry.alias && (deck.placements || []).includes(placement);
      });
      if (!hasDeck) {
        warning(file, `No deck is recorded for ${PLACEMENT_LABELS[placement]} (${entry.alias}).`);
      }
    }
  }

  // Links and photos
  if (week.challongeUrl && !/^https:\/\/([a-z0-9-]+\.)?challonge\.com\/./i.test(week.challongeUrl)) {
    warning(file, `"challongeUrl" should look like https://challonge.com/abc123, so the bracket can be shown.`);
  }
  for (const photo of week.photos || []) {
    if (!(await fileExists(photo))) {
      warning(file, `The photo "${photo}" was not found. Check the folder and file name.`);
    }
  }
}

// A website cannot list a folder, so look for week files just past the
// listed ones, in case someone forgot to add the number to settings.json.
async function checkUnlistedWeeks(listed) {
  const last = Math.max(0, ...listed);
  for (let number = 1; number <= last + 3; number++) {
    if (!listed.includes(number) && (await fileExists(getWeekPath(number)))) {
      warning("data/settings.json", `${getWeekPath(number)} exists, but ${number} is not in "weeks", so the site ignores it.`);
    }
  }
}


/* 3. PLAYOFFS
   ========================================================================== */

function checkPlayoffs(playoffs, known) {
  const file = "data/playoffs.json";
  const seeds = playoffs.seeds || [];

  if (seeds.length > 0 && seeds.length !== 16) {
    problem(file, `"seeds" lists ${seeds.length} bladers. List all 16, or leave it empty to use the rankings.`);
  }
  for (const alias of findRepeats(seeds)) {
    problem(file, `${alias} is in "seeds" more than once.`);
  }

  const names = [...seeds];
  for (const matches of Object.values(playoffs.rounds || {})) {
    for (const match of matches) {
      for (const result of [match, match.match1, match.match2]) {
        if (result?.winner) names.push(result.winner);
      }
    }
  }
  for (const alias of new Set(names)) {
    if (known.aliases && !known.aliases.has(alias)) {
      problem(file, `"${alias}" is not in bladers.json, so that result is ignored. Check the spelling.`);
    }
  }
}


/* 4. SHOWING THE REPORT
   ========================================================================== */

function buildList(title, items, className) {
  if (items.length === 0) return "";

  const rows = items.map(function (item) {
    return `<li><strong>${escapeHtml(item.file)}</strong> ${escapeHtml(item.text)}</li>`;
  });

  return `
    <section class="check-group ${className}">
      <h2>${title} (${items.length})</h2>
      <ul>${rows.join("")}</ul>
    </section>`;
}

async function runChecks() {
  const container = document.getElementById("check");

  const [settings, bladers, parts, playoffs] = await Promise.all([
    tryLoad("data/settings.json"),
    tryLoad("data/bladers.json"),
    tryLoad("data/parts.json"),
    tryLoad("data/playoffs.json")
  ]);

  const known = {
    aliases: bladers ? new Set(bladers.map(function (blader) { return blader.alias; })) : null,
    parts: parts
  };

  if (settings) checkSettings(settings);
  if (bladers) await checkBladers(bladers);
  if (parts) checkParts(parts);

  const listed = Array.isArray(settings?.weeks) ? settings.weeks : [];
  for (const number of listed) {
    const week = await tryLoad(getWeekPath(number));
    if (week) await checkWeek(week, number, known);
  }
  if (settings) await checkUnlistedWeeks(listed);
  if (playoffs) checkPlayoffs(playoffs, known);

  const { problems, warnings } = report;
  const summary = problems.length === 0 && warnings.length === 0
    ? `<div class="card check-clear"><h2>No problems found</h2><p>Checked ${plural(listed.length, "week")}, the bladers, the parts and the playoffs.</p></div>`
    : `<p class="check-summary">Checked ${plural(listed.length, "week")}. Found ${plural(problems.length, "problem")} and ${plural(warnings.length, "warning")}.</p>`;

  container.innerHTML =
    summary +
    buildList("Problems: fix these", problems, "is-problem") +
    buildList("Warnings: check these", warnings, "is-warning");
}

runChecks().catch(function (error) {
  console.error(error);
  document.getElementById("check").innerHTML = buildMessage("The check stopped", escapeHtml(error.message));
});
