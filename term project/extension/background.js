import { api, getSession } from './api.js';

// The server does all checking. The service worker only polls for new alerts and
// turns them into Chrome notifications (MV3 workers are short-lived, so use alarms).

const ALARM = 'poll-alerts';
const POLL_MINUTES = 5;

function ensureAlarm() {
  chrome.alarms.get(ALARM, (a) => {
    if (!a) chrome.alarms.create(ALARM, { periodInMinutes: POLL_MINUTES, delayInMinutes: 0.5 });
  });
}

async function pollAlerts() {
  if (!(await getSession())) return;
  const r = await api('/api/v1/alerts?unseen=1');
  if (!r.ok || !Array.isArray(r.data) || !r.data.length) return;

  const { alertUrls = {} } = await chrome.storage.session.get('alertUrls');
  for (const a of r.data.slice(0, 5)) {
    const id = `alert-${a.id}`;
    alertUrls[id] = a.url;
    chrome.notifications.create(id, {
      type: 'basic',
      iconUrl: 'icons/icon128.png',
      title: 'Watch Alerts',
      message: String(a.message).slice(0, 250),
      priority: 2,
    });
  }
  await chrome.storage.session.set({ alertUrls });
  await api('/api/v1/alerts/seen', { method: 'POST', body: { ids: r.data.map((a) => a.id) } });

  const { badge = 0 } = await chrome.storage.local.get('badge');
  const next = badge + r.data.length;
  await chrome.storage.local.set({ badge: next });
  chrome.action.setBadgeBackgroundColor({ color: '#0f766e' });
  chrome.action.setBadgeText({ text: String(next) });
}

chrome.notifications.onClicked.addListener(async (id) => {
  const { alertUrls = {} } = await chrome.storage.session.get('alertUrls');
  const url = alertUrls[id];
  if (url && /^https:\/\//.test(url)) chrome.tabs.create({ url });
  chrome.notifications.clear(id);
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM) pollAlerts();
});

chrome.runtime.onMessage.addListener((msg) => {
  if (msg?.type === 'poll-now') pollAlerts();
});

chrome.runtime.onInstalled.addListener(ensureAlarm);
chrome.runtime.onStartup.addListener(ensureAlarm);
ensureAlarm();
