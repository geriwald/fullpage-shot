# Chrome Web Store listing

## Summary (132 chars max, comes from the manifest description)

Full-page screenshots in a single shot: no scrolling, no stitching. Also captures web apps that scroll inside a panel.

## Description

Full Page Shot saves a screenshot of the entire page of the current tab as a PNG, straight to your downloads folder. It takes about a second, even on very long pages.

Why it is fast: most full-page tools scroll through the page, take one screenshot per screen and stitch them together, so you watch the page jump around for several seconds. Full Page Shot asks Chrome to render the whole page at once and captures it in a single shot. No scrolling, no stitching, no flicker.

- One click on the toolbar button, the right-click menu, or Alt+Shift+S.
- Captures the full height of the page, not only the visible part.
- Handles web apps that scroll inside an inner panel (settings pages, dashboards, chat apps), where most screenshot tools stop at the bottom of the screen.
- Saves directly, without opening an editor or a new tab.
- No account, no upload, no tracking: everything stays on your computer.

Files are named after the page title and the time of the capture.

## Category

Tools

## Single purpose

Save a full-height screenshot of the current tab to the downloads folder.

## Permission justifications

- debugger: Chrome only exposes full-height page rendering through the DevTools protocol. The extension attaches to the current tab when the user triggers a capture, temporarily resizes the rendering viewport to the page's full height, captures it, restores it and detaches.
- downloads: saves the PNG file to the user's downloads folder.
- contextMenus: adds a "Full page screenshot" entry to the page's right-click menu.
- activeTab: limits the capture to the tab the user is looking at when they trigger it.

## Data usage

No user data is collected or transmitted.

## Additional fields

- Website: https://github.com/geriwald/fullpage-shot
- Support URL: https://github.com/geriwald/fullpage-shot/issues
