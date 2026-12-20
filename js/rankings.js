/* rankings.js
   Draws the season standings on rankings.html.
   The numbers come from data.js. This file only turns them into HTML.
*/

// The number columns between the blader's name and their points.
const COUNT_COLUMNS = [
  { key: "events", label: "Events" },
  { key: "firsts", label: "1st", className: "is-gold" },
  { key: "seconds", label: "2nd", className: "is-silver" },
  { key: "thirds", label: "3rd", className: "is-bronze" },
  { key: "topCuts", label: "Top cuts" },
  { key: "swissKings", label: "Swiss King", className: "is-swiss-king" }
];

// One blader's row.
function buildRow(row, playoffs) {
  const classes = [];
  if (row.rank === 1) classes.push("is-leader");
  if (row.rank <= playoffs.twiceToBeatSeeds) classes.push("is-ttb");

  const counts = COUNT_COLUMNS.map(function (column) {
    const value = row[column.key];
    // Zeros are dimmed so the real achievements stand out.
    return `<td class="${value === 0 ? "muted" : ""}">${value}</td>`;
  });

  return `
    <tr class="${classes.join(" ")}">
      <td class="col-rank"><span class="rank">${row.rank}</span>${buildMovement(row.movement)}</td>
      <th class="col-blader" scope="row">${buildBladerLink(row.alias)}</th>
      ${counts.join("")}
      <td class="col-points">${row.points}</td>
    </tr>`;
}

// A row with a label across the whole table, such as the playoff line.
function buildLabelRow(className, text) {
  const columnCount = COUNT_COLUMNS.length + 3;   // plus rank, blader, points
  return `
    <tr class="label-row ${className}">
      <td colspan="${columnCount}"><span>${text}</span></td>
    </tr>`;
}

function buildTable(standings, settings) {
  const { spots, twiceToBeatSeeds } = settings.playoffs;

  const headings = COUNT_COLUMNS.map(function (column) {
    return `<th scope="col" class="${column.className || ""}">${column.label}</th>`;
  });

  let body = buildLabelRow("is-ttb", `Twice-to-beat zone: top ${twiceToBeatSeeds}`);

  for (const row of standings) {
    body += buildRow(row, settings.playoffs);

    if (row.rank === spots) {
      body += buildLabelRow("is-playoff-line", `Playoff line: top ${spots} qualify`);
    }
  }

  // tabindex lets keyboard users focus the table and scroll it sideways.
  return `
    <p class="scroll-hint">Swipe the table sideways for more stats.</p>
    <div class="table-scroll" tabindex="0" role="region" aria-label="Season standings">
      <table class="standings">
        <thead>
          <tr>
            <th class="col-rank" scope="col">Rank</th>
            <th class="col-blader" scope="col">Blader</th>
            ${headings.join("")}
            <th class="col-points" scope="col">Points</th>
          </tr>
        </thead>
        <tbody>${body}</tbody>
      </table>
    </div>`;
}

async function showRankings() {
  const container = document.getElementById("rankings");

  try {
    const { settings, weeks, problems } = await loadLeagueData();
    const standings = getStandingsWithMovement(weeks, settings);

    container.innerHTML =
      buildProblemNotice(problems) +
      (standings.length > 0 ? buildTable(standings, settings) : buildNoResults()) +
      buildExplanation(settings);
  } catch (error) {
    console.error(error);   // the details, for whoever is fixing it
    container.innerHTML = buildLoadError();
  }
}

showRankings();
