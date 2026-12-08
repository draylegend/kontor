// What the page asks the main process to do with labels: one schema (TypeBox) for the page, which
// builds the action, and the main process, which checks it again (the page could send anything).

import { Type } from 'typebox';
import type { Static } from 'typebox';

// Not empty, not only spaces; IMAP takes any other mailbox name.
const Name = Type.String({ pattern: /\S/u.source });

export const LabelActionSchema = Type.Union([
  Type.Object({ kind: Type.Literal('select'), name: Name }),
  Type.Object({ kind: Type.Literal('create'), name: Name }),
  Type.Object({ kind: Type.Literal('rename'), name: Name, to: Name }),
  Type.Object({ kind: Type.Literal('delete'), name: Name }),
]);
export type LabelAction = Static<typeof LabelActionSchema>;
