import type { Mail } from '@kontor/rpc';
import type { MessageEnvelopeObject } from 'imapflow';

export const toMail = (
  uid: number,
  { subject = '', from: [sender] = [], date }: MessageEnvelopeObject = {},
): Mail => ({
  uid,
  // The first non-empty of name and address: imapflow gives an empty name when there is none.
  from: [sender?.name, sender?.address].find(Boolean) ?? '',
  subject,
  date: date instanceof Date ? date.toISOString() : typeof date === 'string' ? date : '',
});
