/* week.js
   Draws one week's results on week.html.
   The address decides which week: week.html?w=2 shows Week 2.
   Without a number, the latest week is shown.
*/

// The row of week numbers at the top.
function buildWeekSelector(weeks, currentNumber) {
  const links = weeks.map(function (week) {
    const current = week.week === currentNumber ? ' aria-current="page"' : "";
    return `
      <a href="week.html?w=${week.week}"${current}>
        <span class="visually-hidden">Week </span>${week.week}
      </a>`;
  });

  return `
    <nav class="week-selector" aria-label="Choose a week">
      <span aria-hidden="true">Week</span>
      ${links.join("")}
    </nav>`;
}

// "2027-01-17" becomes "January 17, 2027".
function formatDate(dateText) {
  // Adding a time makes the browser read it as a local date. Without it, the
  // date can show up as the day before in some time zones.
  const date = new Date(`${dateText}T00:00:00`);
  return date.toLocaleDateString("en-US", { dateStyle: "long" });
}

// Puts the week's details in the title area, which is already on the page.
function fillBanner(week) {
  document.title = `Week ${week.week} | PBXL`;
  document.getElementById("week-title").textContent = `Week ${week.week}`;
  document.getElementById("week-details").innerHTML = `
    ${formatDate(week.date)}, ${escapeHtml(week.venue)}<br>
    ${plural(week.results.length, "blader")} attended, top ${week.topCutSize} cut`;
}

// Cards for 1st, 2nd, 3rd and the Swiss King, each with their deck.
// If the Swiss King also reached the podium, one card shows both.
function buildPodium(week, settings) {
  const cards = [];

  for (const place of ["1st", "2nd", "3rd"]) {
    const entry = week.results.find(function (item) { return item.result === place; });
    if (entry) {
      cards.push(buildWinner(getResultLabel(entry), getWinnerClass(entry), entry, week, settings));
    }
  }

  // PLACE_CLASSES only has the top 3, so this skips a Swiss King shown above.
  const swissKing = week.results.find(function (entry) { return entry.swissKing; });
  if (swissKing && !PLACE_CLASSES[swissKing.result]) {
    cards.push(buildWinner("Swiss King", "is-swiss-king", swissKing, week, settings));
  }

  return `<div class="podium">${cards.join("")}</div>`;
}

// Everyone who attended, with the most points first.
function buildPointsEarned(week, settings) {
  const rows = week.results.map(function (entry) {
    return { entry: entry, points: getPointsForResult(entry, settings) };
  });

  rows.sort(function (a, b) { return b.points - a.points; });

  const items = rows.map(function ({ entry, points }) {
    return `
      <li>
        <span class="top-name">${buildBladerLink(entry.alias)}</span>
        <span class="muted">${getResultLabel(entry)}</span>
        <span class="top-points">${points}<span class="visually-hidden"> points</span></span>
      </li>`;
  });

  return `
    <section class="card">
      <h2>Points earned this week</h2>
      <ul class="points-earned">${items.join("")}</ul>
    </section>`;
}

// Turns a normal Challonge link into the address made for embedding:
//   https://challonge.com/abc123  ->  https://challonge.com/abc123/module
// Returns null when the link is missing or is not a Challonge link.
function getChallongeEmbedUrl(link) {
  if (!link) return null;

  try {
    const url = new URL(link);   // fails if the text is not a web address
    const isChallonge =
      url.hostname === "challonge.com" || url.hostname.endsWith(".challonge.com");
    const path = url.pathname.replace(/\/+$/, "");   // remove slashes at the end

    if (!isChallonge || path === "") return null;
    return `https://${url.hostname}${path}/module`;
  } catch (error) {
    return null;
  }
}

function buildBracket(week) {
  const embedUrl = getChallongeEmbedUrl(week.challongeUrl);
  if (!embedUrl) return "";

  // "lazy" waits to load the bracket until the visitor scrolls near it.
  return `
    <section class="week-section">
      <h2>Swiss rounds and bracket</h2>
      <iframe class="bracket" src="${escapeHtml(embedUrl)}" loading="lazy" allowfullscreen
        title="Week ${week.week} Swiss standings and bracket on Challonge"></iframe>
      <a class="button button-dark" href="${escapeHtml(week.challongeUrl)}">Open on Challonge</a>
    </section>`;
}

function buildPhotos(week, settings) {
  if (week.photos.length === 0 && !week.albumUrl) return "";

  const photos = week.photos.map(function (path, index) {
    const safePath = escapeHtml(path);
    return `
      <a href="${safePath}">
        <img src="${safePath}" alt="Week ${week.week} highlight photo ${index + 1}" loading="lazy">
      </a>`;
  });

  const album = week.albumUrl
    ? `<p>${escapeHtml(settings.albumBaseNote)}.</p>
       <a class="button button-dark" href="${escapeHtml(week.albumUrl)}">View full album</a>`
    : "";

  return `
    <section class="week-section">
      <h2>Photo highlights</h2>
      <div class="photo-grid">${photos.join("")}</div>
      ${album}
    </section>`;
}

async function showWeek() {
  const container = document.getElementById("week");

  try {
    const { settings, weeks, problems } = await loadLeagueData();

    if (weeks.length === 0) {
      container.innerHTML = buildProblemNotice(problems) + buildNoResults();
      return;
    }

    // Read the number after "?w=" in the address. get() gives null if absent.
    const requested = new URLSearchParams(window.location.search).get("w");
    const week = requested === null
      ? weeks[weeks.length - 1]
      : weeks.find(function (item) { return item.week === Number(requested); });

    if (!week) {
      container.innerHTML =
        buildWeekSelector(weeks, null) +
        buildMessage("No results for that week", "Choose one of the weeks above.");
      return;
    }

    fillBanner(week);
    container.innerHTML =
      buildWeekSelector(weeks, week.week) +
      buildPodium(week, settings) +
      buildPointsEarned(week, settings) +
      buildBracket(week) +
      buildPhotos(week, settings);
  } catch (error) {
    console.error(error);
    container.innerHTML = buildLoadError();
  }
}

showWeek();
