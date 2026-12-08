// The app's modules in sidebar order; each gets a route of the same path.

export interface Section {
  readonly label: string;
  readonly path: string;
}

export const SECTIONS: readonly Section[] = [
  { label: 'Leads', path: 'leads' },
  { label: 'Inbox', path: 'inbox' },
  { label: 'Contacts', path: 'contacts' },
  { label: 'Tasks', path: 'tasks' },
  { label: 'Content', path: 'content' },
  { label: 'Calendar', path: 'calendar' },
  { label: 'Payments', path: 'payments' },
];
