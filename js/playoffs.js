/* playoffs.js
   Draws the Top 16 playoff bracket on playoffs.html, from data/playoffs.json.

   The file only holds results. Who plays whom is worked out here:
   - Round of 16: 1 v 16, 8 v 9, 5 v 12, 4 v 13, 6 v 11, 3 v 14, 7 v 10, 2 v 15.
   - Every later match is the winners of two neighbouring matches.
   - Seeds 1 to 8 have twice-to-beat in the Round of 16.
*/

// The Round of 16 pairs, in bracket order. Neighbours meet in the next round.
const BRACKET_ORDER = [[1, 16], [8, 9], [5, 12], [4, 13], [6, 11], [3, 14], [7, 10], [2, 15]];

const ROUNDS = [
  { id: "roundOf16", title: "Round of 16" },
  { id: "quarterfinals", title: "Quarterfinals" },
  { id: "semifinals", title: "Semifinals" },
  { id: "final", title: "Final" }
];


/* 1. WORKING OUT THE BRACKET
   ========================================================================== */

// Marks a place that is still waiting for the winner of an earlier match.
// This is different from null, which means nobody: an empty seed, a bye.
const TO_BE_DECIDED = { pending: true };

// True for a real blader, false for an empty place or one still to be decided.
function isPlayer(player) {
  return Boolean(player) && player !== TO_BE_DECIDED;
}

// The 16 seeds as { seed, alias }. They come from playoffs.json, or from the
// season rankings when the file lists none.
function getSeeds(playoffs, standings) {
  const aliases = playoffs.seeds.length > 0
    ? playoffs.seeds
    : standings.slice(0, 16).map(function (row) { return row.alias; });

  return aliases.map(function (alias, index) {
    return { seed: index + 1, alias: alias };
  });
}

// True when "result" names one of the two players as the winner.
function isValidResult(result, a, b) {
  return Boolean(result && a && b && (result.winner === a.alias || result.winner === b.alias));
}

// Works out who won a match. Returns the winning player, or TO_BE_DECIDED
// while the match is not finished. With nobody on one side (a bye), the
// other player advances without playing.
//   twiceToBeat   true when player "a" only has to win once
function getWinner(a, b, result, twiceToBeat) {
  if (a === TO_BE_DECIDED || b === TO_BE_DECIDED) return TO_BE_DECIDED;
  if (!a || !b) return a || b;   // a bye, or nobody at all (null)

  const match1 = result?.match1 || result;   // later rounds have one match
  if (!isValidResult(match1, a, b)) return TO_BE_DECIDED;

  const firstWinner = match1.winner === a.alias ? a : b;

  // The higher seed won Match 1, or there is no twice-to-beat: it is over.
  if (firstWinner === a || !twiceToBeat) return firstWinner;

  // The lower seed won Match 1, so Match 2 decides.
  const match2 = result.match2;
  if (!isValidResult(match2, a, b)) return TO_BE_DECIDED;
  return match2.winner === a.alias ? a : b;
}

// Builds every round: [{ round, matches: [{ a, b, result, winner, twiceToBeat }] }]
function buildBracket(seeds, playoffs, settings) {
  const bySeed = new Map(seeds.map(function (player) { return [player.seed, player]; }));
  const ttbSeeds = settings.playoffs.twiceToBeatSeeds;

  let pairs = BRACKET_ORDER.map(function ([high, low]) {
    return [bySeed.get(high) || null, bySeed.get(low) || null];
  });

  return ROUNDS.map(function (round) {
    const results = playoffs.rounds[round.id] || [];

    const matches = pairs.map(function ([a, b], index) {
      const twiceToBeat = round.id === "roundOf16" && isPlayer(a) && a.seed <= ttbSeeds;
      const result = results[index] || null;
      return { a, b, result, twiceToBeat, winner: getWinner(a, b, result, twiceToBeat) };
    });

    // Pair up the winners for the next round: 1st with 2nd, 3rd with 4th...
    pairs = [];
    for (let i = 0; i < matches.length; i += 2) {
      pairs.push([matches[i].winner, matches[i + 1]?.winner ?? null]);
    }

    return { round, matches };
  });
}


/* 2. DRAWING IT
   ========================================================================== */

function buildPlayer(player, match) {
  if (!isPlayer(player)) {
    const label = player === TO_BE_DECIDED ? "To be decided" : "No opponent";
    return `<li class="match-player is-empty"><span class="rank"></span><span>${label}</span></li>`;
  }

  const isWinner = match.winner === player;
  const ttb = match.twiceToBeat && player === match.a
    ? `<span class="badge is-ttb" title="Twice-to-beat">TTB</span>`
    : "";

  return `
    <li class="match-player ${isWinner ? "is-winner" : ""}">
      <span class="rank">${player.seed}</span>
      <span class="top-name">${buildBladerLink(player.alias)}</span>
      ${ttb}
      ${isWinner ? `<span class="visually-hidden">, advances</span>` : ""}
    </li>`;
}

// One line about one game, for example "Match 1: Max won 4-3".
function describeResult(label, result, a, b) {
  if (!isValidResult(result, a, b)) return `${label}: not played yet`;
  const score = result.score ? ` ${escapeHtml(result.score)}` : "";
  return `${label}: ${escapeHtml(result.winner)} won${score}`;
}

function buildMatch(match) {
  const { a, b, result } = match;
  let lines = [];

  if (a === TO_BE_DECIDED || b === TO_BE_DECIDED) {
    lines.push("Waiting for the previous round");
  } else if (a && b && match.twiceToBeat) {
    lines.push(describeResult("Match 1", result?.match1, a, b));

    const match1 = result?.match1;
    if (isValidResult(match1, a, b) && match1.winner === a.alias) {
      lines.push("Match 2: not needed");
    } else {
      lines.push(describeResult("Match 2", result?.match2, a, b));
    }
  } else if (a && b) {
    lines.push(describeResult("Match", result, a, b));
  } else if (a || b) {
    lines.push("No opponent, advances");
  }

  return `
    <section class="card match">
      <ul>${buildPlayer(a, match)}${buildPlayer(b, match)}</ul>
      ${lines.map(function (line) { return `<p class="muted">${line}</p>`; }).join("")}
    </section>`;
}

function buildRound(round) {
  const note = round.round.id === "roundOf16"
    ? `<p>TTB marks twice-to-beat: the lower seed must win twice, with the same deck in both matches.</p>`
    : "";

  return `${note}<div class="match-grid">${round.matches.map(buildMatch).join("")}</div>`;
}

function buildTabs(rounds, currentId) {
  const buttons = rounds.map(function ({ round }) {
    return `
      <button type="button" data-round="${round.id}" aria-pressed="${round.id === currentId}">
        ${round.title}
      </button>`;
  });
  return `<div class="toggle-row" role="group" aria-label="Round">${buttons.join("")}</div>`;
}

function buildChampion(rounds, settings) {
  const final = rounds[rounds.length - 1].matches[0];
  if (!isPlayer(final.winner)) return "";

  return `
    <section class="card winner is-first champion">
      <h2>Season ${settings.season} champion</h2>
      <p class="winner-name">${buildBladerLink(final.winner.alias)}</p>
    </section>`;
}

// Opens the first round that still has matches to play, or the final.
function getCurrentRound(rounds) {
  const open = rounds.find(function ({ matches }) {
    return matches.some(function (match) { return match.winner === TO_BE_DECIDED; });
  });
  return (open || rounds[rounds.length - 1]).round.id;
}

async function showPlayoffs() {
  const container = document.getElementById("playoffs");

  try {
    const [league, playoffs] = await Promise.all([
      loadLeagueData(),
      loadJson("data/playoffs.json")
    ]);
    const { settings, weeks } = league;

    if (!playoffs.active) {
      container.innerHTML =
        buildMessage(
          "Playoffs begin after the season ends",
          `The top ${settings.playoffs.spots} in the rankings qualify.`
        ) +
        `<p class="after-card"><a class="button button-dark" href="rankings.html">See the rankings</a></p>`;
      return;
    }

    const seeds = getSeeds(playoffs, getStandings(weeks, settings));
    const rounds = buildBracket(seeds, playoffs, settings);
    let current = getCurrentRound(rounds);

    function draw() {
      const round = rounds.find(function (item) { return item.round.id === current; });
      container.innerHTML =
        buildChampion(rounds, settings) +
        buildTabs(rounds, current) +
        buildRound(round);
    }

    draw();

    container.addEventListener("click", function (event) {
      const button = event.target.closest("button[data-round]");
      if (!button) return;
      current = button.dataset.round;
      draw();
      // Drawing replaced the buttons, so move the keyboard focus to the new one.
      container.querySelector(`button[data-round="${current}"]`).focus();
    });
  } catch (error) {
    console.error(error);
    container.innerHTML = buildLoadError();
  }
}

showPlayoffs();
