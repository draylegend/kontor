// Gmail, as requests and live state messages from the main process, which holds the client and the
// tokens (main/gmail). Behind an InjectionToken, so tests get a stand-in.

import { InjectionToken } from '@angular/core';
import type { Signal } from '@angular/core';
import { Check } from 'typebox/value';

import type { GmailState, OAuthClient } from '../../../main/gmail/types.ts';
import type { LabelAction } from '../../../shared/label-action.ts';
import { OAuthClientSchema } from '../../../shared/oauth-client.ts';
import { DESKTOP, MAIN_PROCESS, gmailPushedState } from '../main-process.ts';

// Initial token/sync checks talk to Google; longer than Electrobun's default RPC timeout (1 s).
const CHECK_MS = 30_000;

const IDLE_STATE: GmailState = {
  connected: false,
  error: '',
  label: '',
  labels: [],
  threads: [],
};

export interface Gmail {
  readonly available: boolean;
  readonly cancel: () => Promise<void>;
  readonly changeLabel: (action: LabelAction) => Promise<GmailState>;
  readonly connect: (input: OAuthClient) => Promise<GmailState>;
  readonly disconnect: () => Promise<GmailState>;
  readonly liveState: Signal<GmailState | undefined>;
  readonly loadState: () => Promise<GmailState>;
}

const electrobunGmail = (): Gmail => ({
  available: DESKTOP,
  cancel: async () => {
    await MAIN_PROCESS?.request.cancelGmailConnect();
  },
  changeLabel: async action =>
    (await MAIN_PROCESS?.request.changeGmailLabel(action, { maxRequestTime: CHECK_MS })) ??
    IDLE_STATE,
  connect: async input => {
    // The same schema the main process checks: a mistake shows at once, without a round trip.
    if (!Check(OAuthClientSchema, input)) {
      throw new Error('Client ID and client secret are required, without spaces');
    }
    return (
      (await MAIN_PROCESS?.request.connectGmail(input, { maxRequestTime: Infinity })) ?? IDLE_STATE
    );
  },
  disconnect: async () =>
    (await MAIN_PROCESS?.request.disconnectGmail(undefined, { maxRequestTime: CHECK_MS })) ??
    IDLE_STATE,
  liveState: gmailPushedState,
  loadState: async () =>
    (await MAIN_PROCESS?.request.gmailState(undefined, { maxRequestTime: CHECK_MS })) ?? IDLE_STATE,
});

export const GMAIL = new InjectionToken<Gmail>('GMAIL', { factory: electrobunGmail });
