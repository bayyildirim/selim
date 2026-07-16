import { loadData } from '../lib/storage';

const CHECK_ALARM = 'wa-crm-check-reminders';
const NOTIFIED_KEY = 'notifiedReminders';

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create(CHECK_ALARM, { periodInMinutes: 1 });
});

chrome.runtime.onStartup.addListener(() => {
  chrome.alarms.create(CHECK_ALARM, { periodInMinutes: 1 });
});

async function getNotified(): Promise<string[]> {
  const result = await chrome.storage.local.get(NOTIFIED_KEY);
  return (result[NOTIFIED_KEY] as string[] | undefined) ?? [];
}

async function setNotified(ids: string[]): Promise<void> {
  await chrome.storage.local.set({ [NOTIFIED_KEY]: ids });
}

async function checkReminders(): Promise<void> {
  const data = await loadData();
  const now = Date.now();
  const notified = new Set(await getNotified());
  const activeIds = new Set(data.reminders.map((r) => r.id));

  for (const reminder of data.reminders) {
    if (reminder.done || reminder.dueAt > now || notified.has(reminder.id)) {
      continue;
    }
    chrome.notifications.create(reminder.id, {
      type: 'basic',
      iconUrl: chrome.runtime.getURL('icons/icon128.png'),
      title: 'WhatsApp CRM follow-up',
      message: reminder.note || `Follow up with ${reminder.contactName}`,
      priority: 2,
    });
    notified.add(reminder.id);
  }

  // Drop stale ids so re-created reminders can notify again.
  const pruned = [...notified].filter((id) => activeIds.has(id));
  await setNotified(pruned);
}

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === CHECK_ALARM) {
    void checkReminders();
  }
});

chrome.notifications.onClicked.addListener(() => {
  void chrome.tabs.create({ url: 'https://web.whatsapp.com/' });
});
