# WhatsApp CRM — Eazybe-style layer

A Chrome extension (Manifest V3) that adds a lightweight CRM layer on top of
[WhatsApp Web](https://web.whatsapp.com/), inspired by Eazybe.

## Features

- **CRM sidebar** injected into WhatsApp Web, tied to the currently open chat.
- **Contact notes** — private notes per contact, auto-saved.
- **Labels / tags** — colour-coded labels you can toggle per contact.
- **Quick replies** — one-click message templates inserted into the composer.
- **Saved contacts** — star important contacts and browse them in the CRM view.
- **Follow-up reminders** — schedule reminders that fire as desktop notifications.
- **Popup dashboard** — quick stats and upcoming follow-ups from the toolbar.
- **CRM management page** — manage contacts, quick replies, labels and reminders.

All data is stored locally via `chrome.storage.local`. Nothing leaves the browser.

## Tech stack

- React 19 + TypeScript
- Vite 7 + [`@crxjs/vite-plugin`](https://crxjs.dev/) for MV3 bundling
- Shadow DOM isolation for the injected sidebar

## Development

```bash
npm install
npm run dev      # HMR dev build into dist/
```

Then load the extension in Chrome:

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked** and select the `dist/` folder
4. Open <https://web.whatsapp.com/> and click the green **CRM** button (bottom-right)

## Production build

```bash
npm run build    # type-checks then bundles to dist/
```

Load the generated `dist/` folder as an unpacked extension (or zip it for the
Chrome Web Store).

## Scripts

| Script              | Description                          |
| ------------------- | ------------------------------------ |
| `npm run dev`       | Dev build with HMR                   |
| `npm run build`     | Type-check + production build        |
| `npm run lint`      | ESLint                               |
| `npm run typecheck` | TypeScript project build (no emit)   |

## Notes on WhatsApp Web selectors

WhatsApp Web's DOM is obfuscated and changes over time. The selectors in
[`src/content/wa-dom.ts`](src/content/wa-dom.ts) are intentionally defensive and
degrade gracefully, but may need updating if WhatsApp ships a major redesign.
This project is not affiliated with or endorsed by WhatsApp or Meta.
