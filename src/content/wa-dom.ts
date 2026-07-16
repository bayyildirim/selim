/**
 * Helpers that read from and write to the WhatsApp Web DOM.
 *
 * WhatsApp Web ships an obfuscated, frequently-changing DOM, so every selector
 * here is defensive: we try a few strategies and degrade gracefully instead of
 * throwing when the layout changes.
 */

export interface ActiveContact {
  id: string;
  name: string;
  phone?: string;
}

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function looksLikePhone(value: string): boolean {
  return /^[+\d][\d\s()-]{6,}$/.test(value.trim());
}

function queryMain(): HTMLElement | null {
  return document.querySelector<HTMLElement>('#main');
}

/** Reads the currently open chat from the conversation header. */
export function getActiveContact(): ActiveContact | null {
  const main = queryMain();
  if (!main) return null;

  const header = main.querySelector('header');
  if (!header) return null;

  const titleEl =
    header.querySelector<HTMLElement>('span[title]') ??
    header.querySelector<HTMLElement>('[role="button"] span[dir="auto"]') ??
    header.querySelector<HTMLElement>('span[dir="auto"]');

  const name = (titleEl?.getAttribute('title') || titleEl?.textContent || '').trim();
  if (!name) return null;

  const phone = looksLikePhone(name) ? name.replace(/[^\d+]/g, '') : undefined;
  const id = phone ? `phone:${phone}` : `name:${slugify(name)}`;

  return { id, name, phone };
}

function getComposer(): HTMLElement | null {
  const main = queryMain();
  if (!main) return null;
  const footer = main.querySelector('footer');
  const scope = footer ?? main;
  return (
    scope.querySelector<HTMLElement>('div[contenteditable="true"][data-tab]') ??
    scope.querySelector<HTMLElement>('div[contenteditable="true"]')
  );
}

/**
 * Inserts text into the message composer at the caret. Uses the same
 * `insertText` command WhatsApp itself relies on so its internal state updates.
 */
export function insertIntoComposer(text: string): boolean {
  const composer = getComposer();
  if (!composer) return false;

  composer.focus();

  const selection = window.getSelection();
  if (selection && composer.contains(selection.anchorNode) === false) {
    const range = document.createRange();
    range.selectNodeContents(composer);
    range.collapse(false);
    selection.removeAllRanges();
    selection.addRange(range);
  }

  let inserted = false;
  try {
    inserted = document.execCommand('insertText', false, text);
  } catch {
    inserted = false;
  }

  if (!inserted) {
    composer.dispatchEvent(
      new InputEvent('beforeinput', {
        inputType: 'insertText',
        data: text,
        bubbles: true,
        cancelable: true,
      }),
    );
  }

  composer.dispatchEvent(new Event('input', { bubbles: true }));
  return true;
}

/**
 * Watches for chat changes and reports the active contact. Fires immediately
 * with the current contact, then on every relevant DOM mutation (debounced).
 */
export function observeActiveContact(
  callback: (contact: ActiveContact | null) => void,
): () => void {
  let last = '';
  let timer: number | undefined;

  const emit = () => {
    const contact = getActiveContact();
    const key = contact?.id ?? '';
    if (key !== last) {
      last = key;
      callback(contact);
    }
  };

  const schedule = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(emit, 250);
  };

  const observer = new MutationObserver(schedule);
  observer.observe(document.body, { childList: true, subtree: true });
  emit();

  return () => {
    observer.disconnect();
    window.clearTimeout(timer);
  };
}
