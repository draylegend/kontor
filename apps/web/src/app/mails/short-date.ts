/** In local time: `14:05` today, `28 Dec` this year, `28 Dec 2025` before that. */
export const shortDate = (date: string, now = new Date()) => {
  const sent = new Date(date);
  // apps/desktop passes on a date it could not parse as it is.
  if (Number.isNaN(sent.getTime())) return date;
  if (sent.toDateString() === now.toDateString()) {
    return sent.toLocaleTimeString('en-US', { timeStyle: 'short', hourCycle: 'h23' });
  }
  const day = `${sent.getDate()} ${sent.toLocaleDateString('en-US', { month: 'short' })}`;
  return sent.getFullYear() === now.getFullYear() ? day : `${day} ${sent.getFullYear()}`;
};
