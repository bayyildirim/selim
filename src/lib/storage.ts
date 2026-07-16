import {
  type Contact,
  type CrmData,
  type Label,
  type QuickReply,
  type Reminder,
  EMPTY_DATA,
} from './types';

const STORAGE_KEY = 'crmData';

export async function loadData(): Promise<CrmData> {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  const stored = result[STORAGE_KEY] as Partial<CrmData> | undefined;
  return {
    contacts: stored?.contacts ?? { ...EMPTY_DATA.contacts },
    labels: stored?.labels ?? [...EMPTY_DATA.labels],
    quickReplies: stored?.quickReplies ?? [...EMPTY_DATA.quickReplies],
    reminders: stored?.reminders ?? [...EMPTY_DATA.reminders],
  };
}

export async function saveData(data: CrmData): Promise<void> {
  await chrome.storage.local.set({ [STORAGE_KEY]: data });
}

export function onDataChanged(callback: (data: CrmData) => void): () => void {
  const listener = (
    changes: Record<string, chrome.storage.StorageChange>,
    areaName: string,
  ) => {
    if (areaName === 'local' && changes[STORAGE_KEY]) {
      callback(changes[STORAGE_KEY].newValue as CrmData);
    }
  };
  chrome.storage.onChanged.addListener(listener);
  return () => chrome.storage.onChanged.removeListener(listener);
}

export function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function getContact(data: CrmData, id: string): Contact | undefined {
  return data.contacts[id];
}

export function upsertContact(data: CrmData, contact: Contact): CrmData {
  return {
    ...data,
    contacts: { ...data.contacts, [contact.id]: contact },
  };
}

export function upsertQuickReply(data: CrmData, reply: QuickReply): CrmData {
  const exists = data.quickReplies.some((q) => q.id === reply.id);
  const quickReplies = exists
    ? data.quickReplies.map((q) => (q.id === reply.id ? reply : q))
    : [...data.quickReplies, reply];
  return { ...data, quickReplies };
}

export function removeQuickReply(data: CrmData, id: string): CrmData {
  return { ...data, quickReplies: data.quickReplies.filter((q) => q.id !== id) };
}

export function upsertLabel(data: CrmData, label: Label): CrmData {
  const exists = data.labels.some((l) => l.id === label.id);
  const labels = exists
    ? data.labels.map((l) => (l.id === label.id ? label : l))
    : [...data.labels, label];
  return { ...data, labels };
}

export function removeLabel(data: CrmData, id: string): CrmData {
  const contacts: Record<string, Contact> = {};
  for (const [key, contact] of Object.entries(data.contacts)) {
    contacts[key] = {
      ...contact,
      labelIds: contact.labelIds.filter((l) => l !== id),
    };
  }
  return { ...data, labels: data.labels.filter((l) => l.id !== id), contacts };
}

export function upsertReminder(data: CrmData, reminder: Reminder): CrmData {
  const exists = data.reminders.some((r) => r.id === reminder.id);
  const reminders = exists
    ? data.reminders.map((r) => (r.id === reminder.id ? reminder : r))
    : [...data.reminders, reminder];
  return { ...data, reminders };
}

export function removeReminder(data: CrmData, id: string): CrmData {
  return { ...data, reminders: data.reminders.filter((r) => r.id !== id) };
}
