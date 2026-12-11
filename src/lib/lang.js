// Works out which language a message asks for, so "Roman Urdu mein samjhao"
// gets a Roman Urdu answer even when the English toggle is on.
// Returns 'ur', 'en' or null (no clear request).
export function askedLanguage(message) {
  const m = String(message || '').toLowerCase();
  if (/\b(roman\s*urdu|urdu\s*(me|mein|main|mai|men|in)|in\s*urdu|urdu\s*language)\b/.test(m)) return 'ur';
  if (/\b(in\s*english|english\s*(me|mein|main|mai|men)|english\s*language)\b/.test(m)) return 'en';
  return null;
}
