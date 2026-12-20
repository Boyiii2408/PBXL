/* home.js
   Fills in the season status, latest winners and top 5 on index.html.
*/

// The line under the logo, for example "Season 1, Week 3" and "Season end TBA".
function buildSeasonStatus(settings, latestWeek) {
  if (!latestWeek) {
    return `<strong>Season ${settings.season}</strong> <span>Starting soon</span>`;
  }

  let ending = "Season end TBA";

  if (settings.seasonEndWeek !== null) {
    const weeksLeft = settings.seasonEndWeek - latestWeek.week;

    if (weeksLeft > 0) {
      const countdown = weeksLeft === 1 ? "Final week" : `Final ${weeksLeft} weeks`;
      ending = `${countdown}, season ends Week ${settings.seasonEndWeek}`;
    } else {
      ending = "Season complete";
    }
  }

  return `<strong>Season ${settings.season}, Week ${latestWeek.week}</strong> <span>${ending}</span>`;
}

function buildWinners(week, settings) {
  const champion = week.results.find(function (entry) { return entry.result === "1st"; });
  const swissKing = week.results.find(function (entry) { return entry.swissKing; });

  // The same blader won both: show one wide panel instead of two.
  if (champion && champion === swissKing) {
    return buildWinner(
      `Week ${week.week} champion and Swiss King`, "is-first is-both", champion, week, settings
    );
  }

  let html = "";
  if (champion) {
    html += buildWinner(`Week ${week.week} champion`, "is-first", champion, week, settings);
  }
  if (swissKing) {
    html += buildWinner(`Week ${week.week} Swiss King`, "is-swiss-king", swissKing, week, settings);
  }
  return html;
}

function buildTopFive(standings) {
  const rows = standings.slice(0, 5).map(function (row) {
    return `
      <li>
        <span class="rank">${row.rank}</span>
        ${buildMovement(row.movement)}
        <span class="top-name">${buildBladerLink(row.alias)}</span>
        <span class="top-points">${row.points}<span class="visually-hidden"> points</span></span>
      </li>`;
  });

  return `
    <section class="card top-five">
      <h2>Season top 5</h2>
      <ol>${rows.join("")}</ol>
      <a class="button" href="rankings.html">See full rankings</a>
    </section>`;
}

async function showHome() {
  const status = document.getElementById("season-status");
  const latest = document.getElementById("latest");

  try {
    const { settings, weeks, problems } = await loadLeagueData();
    const latestWeek = weeks[weeks.length - 1];   // undefined when there are no weeks

    status.innerHTML = buildSeasonStatus(settings, latestWeek);

    if (!latestWeek) {
      latest.innerHTML = buildProblemNotice(problems) + buildNoResults();
      return;
    }

    latest.innerHTML = `
      ${buildProblemNotice(problems)}
      <div class="latest-grid">
        ${buildWinners(latestWeek, settings)}
        ${buildTopFive(getStandingsWithMovement(weeks, settings))}
      </div>
      <a class="button button-dark" href="week.html?w=${latestWeek.week}">
        See all Week ${latestWeek.week} results
      </a>`;
  } catch (error) {
    console.error(error);
    latest.innerHTML = buildLoadError();
  }
}

showHome();
