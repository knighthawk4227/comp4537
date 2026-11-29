# Watch Alerts: Chrome extension

Manifest V3, plain JS modules, no build step.

## Load it (unpacked)
1. Open `chrome://extensions`, turn on **Developer mode**.
2. **Load unpacked** and pick this `extension/` folder.
3. Pin the extension, open any Shopify product page and click the bell icon.

For a local backend, set `API_BASE` in `config.js` to `http://localhost:3000`.

## How it works
- **Popup (`popup.*`)**: sign in or sign up (bearer token in `chrome.storage.local`). On a product page it
  injects a small function with `chrome.scripting` that reads the store's public `/products/{handle}.js`,
  then you describe what you want in the chat. The server's AI endpoint turns that into a rule, which you
  confirm before it's saved. A form fallback works without the AI.
- **Background (`background.js`)**: polls `GET /api/v1/alerts?unseen=1` every 5 minutes and shows Chrome
  notifications. Clicking one opens the product.
- All checking happens on the server. The extension holds no API keys.

## Permissions
| Permission | Why |
|---|---|
| `activeTab`, `scripting` | Read the current product's public JSON, only after you click the icon |
| `storage` | Keep your sign-in token |
| `alarms`, `notifications` | Check for new alerts and show them |
| host `api.mitchellschoolwork.net` | Talk to our API |

Privacy policy: https://app.mitchellschoolwork.net/privacy.html
