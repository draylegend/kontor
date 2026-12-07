// TestBed for every spec, zoneless (no zone.js). The explicit afterEach is needed: Angular registers
// its reset only when afterEach is a global, and Vitest globals are off.

import { getTestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { afterEach } from 'vitest';

getTestBed().initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
afterEach(() => {
  getTestBed().resetTestingModule();
});
