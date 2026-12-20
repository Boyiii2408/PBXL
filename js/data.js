/* data.js
   Loads the JSON files and works out points and rankings.
   It never draws anything. Each page's own script does that.

   The functions other scripts use:
     loadLeagueData()                            all the league's data
     getPointsForResult(entry, settings)         one blader's points in one week
     getStandings(weeks, settings)               the season rankings
     getStandingsWithMovement(weeks, settings)   the same, plus rank changes
*/


/* 1. LOADING FILES
   ========================================================================== */

// Downloads one JSON file and turns it into a JavaScript object.
// "async" means the function takes time. "await" waits for each step.
async function loadJson(path) {
  // "no-cache" asks the server if the file changed, so visitors see new
  // results right away instead of an old saved copy.
  const response = await fetch(path, { cache: "no-cache" });

  if (!response.ok) {
    throw new Error(`Could not load ${path} (error ${response.status})`);
  }

  try {
    return await response.json();
  } catch (error) {
    // Usually a missing comma or quote mark in the file.
    throw new Error(`${path} is not valid JSON: ${error.message}`);
  }
}

// Week 3 becomes "data/weeks/week-03.json".
function getWeekPath(weekNumber) {
  const twoDigits = String(weekNumber).padStart(2, "0");
  return `data/weeks/week-${twoDigits}.json`;
}

// Loads everything except the playoffs, which only one page needs.
// Returns { settings, bladers, parts, weeks, problems }.
//   weeks      the week files, oldest first
//   problems   a message for each week file that could not be loaded
async function loadLeagueData() {
  // Promise.all downloads the files at the same time, which is faster.
  const [settings, bladers, parts] = await Promise.all([
    loadJson("data/settings.json"),
    loadJson("data/bladers.json"),
    loadJson("data/parts.json")
  ]);

  const problems = [];

  // One broken week file should not take down the whole site, so a week that
  // fails is reported and left out.
  const loadedWeeks = await Promise.all(
    settings.weeks.map(async function (weekNumber) {
      try {
        return await loadJson(getWeekPath(weekNumber));
      } catch (error) {
        console.error(error);
        problems.push(error.message);
        return null;
      }
    })
  );

  const weeks = loadedWeeks
    .filter(function (week) { return week !== null; })
    .sort(function (a, b) { return a.week - b.week; });

  return { settings, bladers, parts, weeks, problems };
}


/* 2. POINTS
   ========================================================================== */

// Connects the "result" words in the week files to:
//   points   the name of its value in settings.json
//   counts   the counters in the standings that go up by one.
//            A top 3 finish is also a top cut, so it adds to both.
const RESULT_TYPES = {
  "1st": { points: "first", counts: ["firsts", "topCuts"] },
  "2nd": { points: "second", counts: ["seconds", "topCuts"] },
  "3rd": { points: "third", counts: ["thirds", "topCuts"] },
  "topCut": { points: "topCut", counts: ["topCuts"] },
  "participated": { points: "participated", counts: [] }
};

// "entry" is one line from a week's results, for example:
//   { "alias": "Kai", "result": "1st", "swissKing": true }
// The file holds only the best result, so nothing is stacked. The Swiss King
// bonus is the one thing added on top.
function getPointsForResult(entry, settings) {
  const type = RESULT_TYPES[entry.result];

  // A misspelled result earns 0 instead of breaking the page.
  let points = type ? settings.points[type.points] : 0;

  if (entry.swissKing) {
    points += settings.points.swissKingBonus;
  }

  return points;
}


/* 3. RANKINGS
   ========================================================================== */

// Connects the tiebreaker names in settings.json to counters in the standings.
const TIEBREAKER_COUNTS = {
  mostFirst: "firsts",
  mostSwissKing: "swissKings",
  mostSecond: "seconds",
  mostThird: "thirds",
  mostTopCut: "topCuts"
};

// Adds up every week and returns one row per blader, best first.
function getStandings(weeks, settings) {
  const rowsByAlias = new Map();   // a Map finds a blader's row by alias

  for (const week of weeks) {
    for (const entry of week.results) {
      // The first time we see a blader, start their row at zero.
      if (!rowsByAlias.has(entry.alias)) {
        rowsByAlias.set(entry.alias, {
          alias: entry.alias,
          points: 0,
          events: 0,
          firsts: 0,
          seconds: 0,
          thirds: 0,
          topCuts: 0,
          swissKings: 0
        });
      }

      const row = rowsByAlias.get(entry.alias);
      const type = RESULT_TYPES[entry.result];

      row.points += getPointsForResult(entry, settings);
      row.events += 1;
      if (entry.swissKing) row.swissKings += 1;

      if (type) {
        for (const count of type.counts) {
          row[count] += 1;
        }
      }
    }
  }

  const rows = Array.from(rowsByAlias.values());

  rows.sort(function (a, b) {
    return compareRows(a, b, settings.tiebreakers);
  });

  // After sorting, the position in the list is the rank. Lists start at 0.
  rows.forEach(function (row, index) {
    row.rank = index + 1;
  });

  return rows;
}

// Decides which of two bladers ranks higher. sort() expects a negative number
// when a goes first, and a positive number when b goes first.
function compareRows(a, b, tiebreakers) {
  if (a.points !== b.points) {
    return b.points - a.points;
  }

  // Same points: try each tiebreaker in order until one separates them.
  for (const name of tiebreakers) {
    const count = TIEBREAKER_COUNTS[name];
    if (count && a[count] !== b[count]) {
      return b[count] - a[count];
    }
  }

  // Still tied after every tiebreaker: use alphabetical order.
  return a.alias.localeCompare(b.alias);
}

// Adds "movement" to each row by comparing with the rankings a week earlier.
//   2      climbed two places
//   -1     dropped one place
//   0      no change
//   null   was not ranked before
function getStandingsWithMovement(weeks, settings) {
  const current = getStandings(weeks, settings);
  const previous = getStandings(weeks.slice(0, -1), settings);   // all but the last week

  const previousRanks = new Map(
    previous.map(function (row) { return [row.alias, row.rank]; })
  );

  for (const row of current) {
    const oldRank = previousRanks.get(row.alias);
    row.movement = oldRank === undefined ? null : oldRank - row.rank;
  }

  return current;
}
