/* about.js
   The rules on about.html are written in the HTML, so they are easy to edit.
   This file only fills in the numbers that come from settings.json, so the
   rules always match how points are really counted.
*/

// Each <span data-setting="..."> on the page gets the value with that name.
function getSettingValues(settings) {
  const end = settings.seasonEndWeek;

  return {
    spots: settings.playoffs.spots,
    twiceToBeatSeeds: settings.playoffs.twiceToBeatSeeds,
    swissKingBonus: settings.points.swissKingBonus,
    seasonEnd: end === null
      ? `The end of Season ${settings.season} has not been announced yet.`
      : `Season ${settings.season} ends after Week ${end}.`
  };
}

async function showRules() {
  try {
    const { settings } = await loadLeagueData();
    const values = getSettingValues(settings);

    document.querySelectorAll("[data-setting]").forEach(function (element) {
      const value = values[element.dataset.setting];
      if (value !== undefined) element.textContent = value;
    });

    document.getElementById("points-rules").innerHTML = buildExplanation(settings);
  } catch (error) {
    // The written rules still make sense with the numbers already in the HTML.
    console.error(error);
  }
}

showRules();
