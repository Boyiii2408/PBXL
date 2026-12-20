/* bladers.js
   Draws the grid of blader cards on bladers.html, best rank first.
   Everyone who has attended at least one event gets a card.
*/

// The small colored labels for wins. Empty text when there are none.
function buildBadges(row) {
  let html = "";
  if (row.firsts > 0) {
    html += `<span class="badge is-gold">${plural(row.firsts, "win")}</span>`;
  }
  if (row.swissKings > 0) {
    html += `<span class="badge is-swiss-king">Swiss King ×${row.swissKings}</span>`;
  }
  return html;
}

// The whole card is one link, so it is easy to tap on a phone.
function buildBladerCard(row, bladers) {
  return `
    <a class="card blader-card" href="${getBladerUrl(row.alias)}">
      ${buildAvatar(row.alias, bladers)}
      <div>
        <h2>${escapeHtml(row.alias)}</h2>
        <p>Rank ${row.rank}, ${plural(row.points, "point")}</p>
        ${buildBadges(row)}
      </div>
    </a>`;
}

async function showBladers() {
  const container = document.getElementById("bladers");

  try {
    const { settings, bladers, weeks, problems } = await loadLeagueData();
    const standings = getStandings(weeks, settings);

    if (standings.length === 0) {
      container.innerHTML = buildProblemNotice(problems) + buildNoResults();
      return;
    }

    const cards = standings.map(function (row) {
      return buildBladerCard(row, bladers);
    });

    container.innerHTML =
      buildProblemNotice(problems) +
      `<div class="blader-grid">${cards.join("")}</div>`;
  } catch (error) {
    console.error(error);
    container.innerHTML = buildLoadError();
  }
}

showBladers();
