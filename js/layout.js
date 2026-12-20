/* layout.js
   Adds the same header, menu and footer to every page, so a change here
   updates the whole site.

   Each page needs two empty elements for this to fill:
     <header class="site-header" id="site-header"></header>
     <footer class="site-footer" id="site-footer"></footer>
*/

// The menu links, in order. To add or rename a link, edit this list.
// "also" lists other pages that should highlight the same link.
const NAV_LINKS = [
  { page: "index", label: "Home" },
  { page: "rankings", label: "Rankings" },
  { page: "week", label: "Weeks" },
  { page: "bladers", label: "Bladers", also: ["blader"] },
  { page: "meta", label: "Podium Meta" },
  { page: "playoffs", label: "Playoffs" },
  { page: "about", label: "Rules" }
];

// Returns the current page name without ".html".
// "/pbxl/rankings.html" becomes "rankings", and "/pbxl/" becomes "index".
function getCurrentPage() {
  const fileName = window.location.pathname.split("/").pop();
  return fileName.replace(".html", "") || "index";
}

// Turns each item in NAV_LINKS into an <a> tag, then joins them together.
function buildLinks() {
  const currentPage = getCurrentPage();

  return NAV_LINKS.map(function (link) {
    const isCurrent =
      link.page === currentPage || (link.also || []).includes(currentPage);
    const currentAttribute = isCurrent ? ' aria-current="page"' : "";
    return `<a href="${link.page}.html"${currentAttribute}>${link.label}</a>`;
  }).join("");
}

function buildHeader() {
  const header = document.getElementById("site-header");
  header.innerHTML = `
    <div class="container">
      <a class="site-logo" href="index.html">
        <img src="assets/logo.svg" alt="PBXL home" width="126" height="36">
      </a>
      <button class="menu-button" type="button" aria-expanded="false" aria-controls="site-nav">
        Menu
      </button>
      <nav class="site-nav" id="site-nav" aria-label="Main">${buildLinks()}</nav>
    </div>
  `;

  // Open and close the menu on phones.
  const menuButton = header.querySelector(".menu-button");
  const nav = header.querySelector(".site-nav");

  menuButton.addEventListener("click", function () {
    // toggle() adds the class if it's missing, or removes it if it's there.
    // It returns true when the class was added.
    const isOpen = nav.classList.toggle("is-open");
    menuButton.setAttribute("aria-expanded", isOpen);
    menuButton.textContent = isOpen ? "Close" : "Menu";
  });
}

function buildFooter() {
  document.getElementById("site-footer").innerHTML = `
    <div class="container">
      <img src="assets/logo.svg" alt="PBXL" width="126" height="36">
      <p>Palawan Beyblade X League</p>
    </div>
  `;
}

buildHeader();
buildFooter();
