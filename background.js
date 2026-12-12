const MENU_ID = "fullpage-shot";
const MAX_HEIGHT = 30000;

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({ id: MENU_ID, title: "Full page screenshot", contexts: ["page"] });
});

chrome.action.onClicked.addListener((tab) => capture(tab));
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === MENU_ID) capture(tab);
});
chrome.commands.onCommand.addListener(async (command) => {
  if (command !== "capture") return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab) capture(tab);
});

function fileName(tab) {
  const title = (tab.title || "page").normalize("NFD").replace(/[̀-ͯ]/g, "");
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "page";
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
  return `${slug}-${stamp}.png`;
}

// Measures the document height and the largest hidden overflow of a main inner
// scroller (apps like claude.ai scroll inside a 100vh container, not the page).
const MEASURE = `(() => {
  const vh = window.innerHeight;
  let inner = 0;
  for (const el of document.querySelectorAll("*")) {
    if (el.clientHeight < vh * 0.4) continue;
    if (!/(auto|scroll|overlay)/.test(getComputedStyle(el).overflowY)) continue;
    inner = Math.max(inner, el.scrollHeight - el.clientHeight);
  }
  return {
    vh,
    width: document.documentElement.clientWidth || window.innerWidth,
    doc: Math.max(document.documentElement.scrollHeight, document.body ? document.body.scrollHeight : 0),
    inner,
  };
})()`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function measure(target) {
  const r = await chrome.debugger.sendCommand(target, "Runtime.evaluate", {
    expression: MEASURE,
    returnByValue: true,
  });
  return r.result.value;
}

async function setViewport(target, width, height) {
  await chrome.debugger.sendCommand(target, "Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await sleep(300);
}

async function capture(tab) {
  const target = { tabId: tab.id };
  try {
    await chrome.debugger.attach(target, "1.3");
  } catch (e) {
    return fail(tab, e);
  }
  try {
    const first = await measure(target);
    const width = Math.ceil(first.width);
    let height = Math.ceil(Math.max(first.doc, first.vh + first.inner));
    // Without resizing the emulated viewport, Chrome only paints the visible area
    // and tiles it over the whole clip height. Growing the viewport also grows
    // 100vh inner scrollers, which may reveal more overflow: iterate a few times.
    for (let i = 0; i < 5; i++) {
      height = Math.min(height, MAX_HEIGHT);
      await setViewport(target, width, height);
      const m = await measure(target);
      const next = Math.ceil(Math.max(m.doc, height + m.inner));
      if (next <= height || height >= MAX_HEIGHT) break;
      height = next;
    }
    const shot = await chrome.debugger.sendCommand(target, "Page.captureScreenshot", {
      format: "png",
      captureBeyondViewport: false,
      clip: { x: 0, y: 0, width, height, scale: 1 },
    });
    await chrome.downloads.download({
      url: "data:image/png;base64," + shot.data,
      filename: fileName(tab),
      conflictAction: "uniquify",
      saveAs: false,
    });
  } catch (e) {
    fail(tab, e);
  } finally {
    await chrome.debugger.sendCommand(target, "Emulation.clearDeviceMetricsOverride").catch(() => {});
    chrome.debugger.detach(target).catch(() => {});
  }
}

function fail(tab, e) {
  console.error("Full Page Shot:", e);
  const message = String(e?.message || e);
  const protectedPage = /extensions gallery|chrome:\/\/|Cannot access|Cannot attach/i.test(message);
  showBubble(tab, protectedPage ? "Sorry, Chrome blocks extensions on this page." : message);
}

// Shows the error in the action popup, anchored under the toolbar icon. The popup
// is only set for this opening, so the next click captures again. If Chrome refuses
// to open it, falls back to an ERR badge with the reason in the tooltip.
async function showBubble(tab, reason) {
  const tabId = tab.id;
  await chrome.action.setPopup({ tabId, popup: `error.html?m=${encodeURIComponent(reason)}` });
  try {
    await chrome.action.openPopup({ windowId: tab.windowId });
  } catch (e) {
    console.error("Full Page Shot: cannot open the error bubble:", e);
    chrome.action.setBadgeBackgroundColor({ color: "#c9301f", tabId });
    chrome.action.setBadgeText({ text: "ERR", tabId });
    chrome.action.setTitle({ title: `Full Page Shot failed: ${reason}`, tabId });
    setTimeout(() => {
      chrome.action.setBadgeText({ text: "", tabId });
      chrome.action.setTitle({ title: "Full page screenshot", tabId });
    }, 15000);
  } finally {
    await chrome.action.setPopup({ tabId, popup: "" });
  }
}
