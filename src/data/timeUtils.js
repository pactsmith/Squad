// Time and Presence Formatting Utilities for Synapse / Squad

/**
 * Format a last-seen ISO timestamp into a WhatsApp/Telegram-style humanized label.
 * - Just now (< 1 min)
 * - X mins ago (< 60 mins)
 * - Today at HH:MM AM/PM
 * - Yesterday at HH:MM AM/PM
 * - D MMM at HH:MM AM/PM (e.g. 14 Oct at 3:15 PM)
 * - D MMM YYYY at HH:MM AM/PM (if different year)
 * 
 * @param {string|Date|null} timestamp 
 * @returns {string} Humanized string
 */
export function formatLastSeen(timestamp) {
  if (!timestamp) return 'Offline';
  try {
    const date = new Date(timestamp);
    if (isNaN(date.getTime())) return 'Offline';

    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    if (diffMs < 0) return 'Online'; // Clock skew edge case
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);

    if (diffSec < 60) {
      return 'Last seen just now';
    }
    if (diffMin < 60) {
      return `Last seen ${diffMin} min${diffMin === 1 ? '' : 's'} ago`;
    }

    const isToday =
      date.getDate() === now.getDate() &&
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear();

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const isYesterday =
      date.getDate() === yesterday.getDate() &&
      date.getMonth() === yesterday.getMonth() &&
      date.getFullYear() === yesterday.getFullYear();

    const timeStr = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });

    if (isToday) {
      return `Last seen today at ${timeStr}`;
    }
    if (isYesterday) {
      return `Last seen yesterday at ${timeStr}`;
    }

    const sameYear = date.getFullYear() === now.getFullYear();
    const dateStr = date.toLocaleDateString([], {
      day: 'numeric',
      month: 'short',
      ...(sameYear ? {} : { year: 'numeric' })
    });

    return `Last seen ${dateStr} at ${timeStr}`;
  } catch (e) {
    return 'Offline';
  }
}

