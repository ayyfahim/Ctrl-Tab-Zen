// ==UserScript==
// @name            Zen Home
// @include         main
// ==/UserScript==
(() => {
  if (window.location.href !== "chrome://browser/content/browser.xhtml" ||
      !Services.prefs.getBoolPref("zen.mac-tab-switcher.home.enabled", true)) return;

  const file = Services.dirsvc.get("UChrm", Ci.nsIFile);
  file.append("zen-home");
  file.append("index.html");
  if (!file.exists()) return;
  const url = Services.io.newFileURI(file).spec;
  const { AboutNewTab } = ChromeUtils.importESModule("resource:///modules/AboutNewTab.sys.mjs");
  const defaults = Services.prefs.getDefaultBranch("");
  // Only change session defaults. User choices and extension overrides win.
  if (!AboutNewTab.newTabURLOverridden || AboutNewTab.newTabURL === url) {
    defaults.setBoolPref("zen.urlbar.replace-newtab", false);
    defaults.setBoolPref("zen.urlbar.open-on-startup", false);
    if (AboutNewTab.newTabURL !== url) AboutNewTab.newTabURL = url;
  }
  if (!Services.prefs.prefHasUserValue("browser.startup.homepage")) {
    defaults.setStringPref("browser.startup.homepage", url);
  }
})();
