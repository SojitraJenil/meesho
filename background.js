async function handleSaveField(e) {
  try {
    const { profileId: r, field: t } = e;

    if (!r || !t) return false;

    let s = (await chrome.storage.local.get(["profiles"])).profiles || {};

    if (!s[r]) return false;

    const i = s[r].fields.findIndex(
      (e) => e.selector === t.selector
    );

    if (i > -1) {
      s[r].fields[i] = t;
    } else {
      s[r].fields.push(t);
    }

    await chrome.storage.local.set({
      profiles: s,
    });

    return true;
  } catch (e) {
    console.error(
      "Jenil-Meesho-1808 Extension: Error saving field",
      e
    );
    return false;
  }
}

chrome.runtime.onMessage.addListener(
  (e, r, t) => {
    if (e.action === "SAVE_FIELD") {
      handleSaveField(e.payload).then(
        (success) => {
          t({ success });
        }
      );

      return true;
    }
  }
);