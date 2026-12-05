// Matches any character outside printable ASCII and tab (English only); escaped, so this file stays ASCII.

export const NON_ASCII = /[^\t\u0020-\u007E]/u;
