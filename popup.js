document.addEventListener("DOMContentLoaded", async () => {
  const t = document.getElementById("app-section");
  const n = document.getElementById("btnLogin");
  const o = document.getElementById("btnVerify");
  const s = document.getElementById("profileSelect");
  const a = document.getElementById("btnNewProfile");
  const i = document.getElementById("btnEditProfile");
  const c = document.getElementById("btnDeleteProfile");
  const r = document.getElementById("btnCapture");
  const l = document.getElementById("btnAutofill");
  const d = document.getElementById("btnExport");
  const u = document.getElementById("btnImport");
  const E = document.getElementById("importFile");
  const m = document.getElementById("statusMessage");

  const f =
    /\/panel\/v3\/new\/cataloging\/[^\/]+\/catalogs\/single\/(add|edit)/;
  let y = {};

  // --- AUTH CHECK ON OPEN ---
showApp();
showStatus(
  "Welcome to Jenil-Meesho-1808 Extension!",
  false
);

  function showAuth() {
    e.style.display = "flex";
    t.style.display = "none";
  }

function showApp() {
  if (t) {
    t.style.display = "block";
  }

  loadProfiles();
}

  async function loadProfiles() {
    const data = await chrome.storage.local.get([
      "profiles",
      "lastSelectedProfileId",
    ]);
    y = data.profiles || {};
    s.innerHTML = '<option value="" disabled>-- Choose --</option>';
    Object.keys(y).forEach((id) => {
      const opt = document.createElement("option");
      opt.value = id;
      opt.textContent = y[id].name;
      s.appendChild(opt);
    });
    if (data.lastSelectedProfileId && y[data.lastSelectedProfileId]) {
      s.value = data.lastSelectedProfileId;
    } else if (Object.keys(y).length > 0) {
      s.selectedIndex = 1;
    }
  }

  async function saveProfiles() {
    await chrome.storage.local.set({ profiles: y });
  }

  function rememberSelection() {
    chrome.storage.local.set({ lastSelectedProfileId: s.value });
  }

  async function ensureContentScript(tabId, retries = 3) {
    for (let i = 0; i < retries; i++) {
      try {
        const response = await chrome.tabs.sendMessage(tabId, {
          action: "PING",
        });
        if (response && response.ready) return { ready: true };
      } catch (e) {
        if (i < retries - 1) await new Promise((r) => setTimeout(r, 500));
      }
    }
    try {
      await chrome.scripting.executeScript({
        target: { tabId },
        files: ["selector-utils.js", "content.js"],
      });
      await new Promise((r) => setTimeout(r, 300));
      const response = await chrome.tabs.sendMessage(tabId, {
        action: "PING",
      });
      if (response && response.ready) return { ready: true };
    } catch (e) {}
    return { ready: false, error: "Content script not responding" };
  }

  function showStatus(text, isError = false) {
    m.textContent = text;
    m.className = "status-message " + (isError ? "error" : "success");
    setTimeout(() => {
      m.textContent = "";
      m.className = "status-message";
    }, 3000);
  }


  // NEW PROFILE button
  a.addEventListener("click", async function () {
    const name = prompt("ENTER PROFILE NAME:");
    if (!name) return;
    const id = "profile_" + Date.now();
    y[id] = { name, fields: [] };
    await saveProfiles();
    await loadProfiles();
    s.value = id;
    rememberSelection();
    showStatus(`CREATED: ${name}`, false);
  });

  // DELETE PROFILE button
  c.addEventListener("click", async function () {
    const id = s.value;
    if (!id) return;
    if (!confirm(`DELETE "${y[id].name}"?`)) return;
    delete y[id];
    await saveProfiles();
    await loadProfiles();
    showStatus("DELETED!", false);
  });

  // EDIT PROFILE button
  i.addEventListener("click", async function () {
    const id = s.value;
    if (!id) return;
    const newName = prompt("NEW NAME:", y[id].name);
    if (!newName || newName === y[id].name) return;
    y[id].name = newName;
    await saveProfiles();
    await loadProfiles();
    s.value = id;
    showStatus("RENAMED!", false);
  });

  // CAPTURE button
  r.addEventListener("click", async function () {
    const id = s.value;
    if (!id) return showStatus("SELECT A PROFILE FIRST!", true);
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });
    if (!tab) return;
    if (!tab.url || !tab.url.includes("supplier.meesho.com"))
      return showStatus("GO TO MEESHO SUPPLIER!", true);
    if (!f.test(new URL(tab.url).pathname))
      return showStatus("GO TO CATALOG PAGE!", true);
    showStatus("Loading...", false);
    const result = await ensureContentScript(tab.id);
    if (!result.ready) return showStatus("REFRESH THE PAGE!", true);
    try {
      await chrome.tabs.sendMessage(tab.id, {
        action: "START_CAPTURE",
        profileId: id,
      });
      window.close();
    } catch (e) {
      showStatus("ERROR! TRY AGAIN", true);
    }
  });

  // AUTOFILL button
  l.addEventListener("click", async function () {
    const id = s.value;
    if (!id) return showStatus("SELECT A PROFILE FIRST!", true);
    const profile = y[id];
    if (!profile || profile.fields.length === 0)
      return showStatus("NO FIELDS SAVED!", true);
    const [tab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });
    if (!tab) return;
    if (!tab.url || !tab.url.includes("supplier.meesho.com"))
      return showStatus("GO TO MEESHO SUPPLIER!", true);
    if (!f.test(new URL(tab.url).pathname))
      return showStatus("GO TO CATALOG PAGE!", true);
    showStatus("Loading...", false);
    const result = await ensureContentScript(tab.id);
    if (!result.ready) return showStatus("REFRESH THE PAGE!", true);
    try {
      await chrome.tabs.sendMessage(tab.id, {
        action: "AUTOFILL",
        data: profile,
      });
      showStatus("AUTOFILL STARTED...", false);
    } catch (e) {
      showStatus("ERROR! TRY AGAIN", true);
    }
  });

  // EXPORT button
  d.addEventListener("click", function () {
    if (Object.keys(y).length === 0)
      return showStatus("NO PROFILES TO EXPORT!", true);
    const blob = new Blob([JSON.stringify(y, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download =`jenil-meesho-1808-profiles-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showStatus("EXPORTED!", false);
  });

  // IMPORT button
  u.addEventListener("click", () => E.click());

  E.addEventListener("change", function (e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const imported = JSON.parse(e.target.result);
        if (typeof imported !== "object") throw new Error("Invalid format");
        const existingCount = Object.keys(y).length;
        const importCount = Object.keys(imported).length;
        let mode = "replace";
        if (existingCount > 0) {
          mode = confirm(
            `You have ${existingCount} existing profiles.\n\nOK = MERGE\nCancel = REPLACE`,
          )
            ? "merge"
            : "replace";
        }
        if (mode === "merge") {
          for (const [id, profile] of Object.entries(imported)) {
            if (y[id]) {
              const newId =
                "profile_" +
                Date.now() +
                "_" +
                Math.random().toString(36).substr(2, 5);
              y[newId] = profile;
            } else {
              y[id] = profile;
            }
          }
        } else {
          y = imported;
        }
        await saveProfiles();
        await loadProfiles();
        showStatus(`IMPORTED ${importCount} PROFILES!`, false);
      } catch (e) {
        showStatus("INVALID FILE!", true);
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  });

  s.addEventListener("change", rememberSelection);
});
