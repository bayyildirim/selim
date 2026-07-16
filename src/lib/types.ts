export interface Label {
  id: string;
  name: string;
  color: string;
}

export interface Contact {
  /** Stable key derived from the WhatsApp chat (phone number when available). */
  id: string;
  name: string;
  phone?: string;
  notes: string;
  labelIds: string[];
  saved: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface QuickReply {
  id: string;
  title: string;
  text: string;
}

export interface Reminder {
  id: string;
  contactId: string;
  contactName: string;
  note: string;
  dueAt: number;
  done: boolean;
  createdAt: number;
}

export interface CrmData {
  contacts: Record<string, Contact>;
  labels: Label[];
  quickReplies: QuickReply[];
  reminders: Reminder[];
}

export const DEFAULT_LABELS: Label[] = [
  { id: 'lead', name: 'Lead', color: '#2196f3' },
  { id: 'customer', name: 'Customer', color: '#4caf50' },
  { id: 'follow-up', name: 'Follow-up', color: '#ff9800' },
  { id: 'vip', name: 'VIP', color: '#9c27b0' },
  { id: 'closed', name: 'Closed', color: '#607d8b' },
];

export const DEFAULT_QUICK_REPLIES: QuickReply[] = [
  { id: 'qr-greeting', title: 'Greeting', text: 'Hi! Thanks for reaching out. How can I help you today?' },
  { id: 'qr-pricing', title: 'Pricing', text: 'Here is our pricing information. Let me know if you have any questions!' },
  { id: 'qr-followup', title: 'Follow-up', text: 'Just following up on our previous conversation. Are you still interested?' },
  { id: 'qr-thanks', title: 'Thank you', text: 'Thank you for your time! Feel free to reach out anytime.' },
];

export const EMPTY_DATA: CrmData = {
  contacts: {},
  labels: DEFAULT_LABELS,
  quickReplies: DEFAULT_QUICK_REPLIES,
  reminders: [],
};
