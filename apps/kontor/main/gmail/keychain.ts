// Gmail's secrets in the system's credential store (Bun.secrets: Windows Credential Manager, macOS
// Keychain, Linux libsecret): every user has one, no other app to install or account to share. The
// OAuth client is the one the user imported in the app; the refresh token is written on sign-in.

import { Type } from 'typebox';
import { Check } from 'typebox/value';

import { errorText } from '../../shared/error-text.ts';

const SERVICE = 'dev.draylegend.kontor.gmail';

const SECRETS = ['client_id', 'client_secret', 'refresh_token'] as const;

export type Secret = (typeof SECRETS)[number];

const PlatformError = Type.Object({ code: Type.Literal('ERR_SECRETS_PLATFORM_ERROR') });

const explainPlatformError = (error: unknown): never => {
  if (Check(PlatformError, error)) {
    throw new Error(
      `System credential store is unavailable (${errorText(error)}). On Linux, install libsecret and run a Secret Service keyring (GNOME Keyring or KWallet).`,
      { cause: error },
    );
  }
  throw error;
};

/**
 * Reads one secret.
 * @param name - The secret.
 * @returns Its value; empty when it is not stored yet.
 */
export const readSecret = async (name: Secret): Promise<string> => {
  try {
    return (await Bun.secrets.get({ name, service: SERVICE })) ?? '';
  } catch (error) {
    return explainPlatformError(error);
  }
};

/**
 * Stores one secret, replacing its old value.
 * @param name - The secret.
 * @param value - Its new value.
 * @returns When it is stored.
 */
export const writeSecret = async (name: Secret, value: string): Promise<void> => {
  try {
    await Bun.secrets.set({ name, service: SERVICE, value });
  } catch (error) {
    explainPlatformError(error);
  }
};

/**
 * Deletes one secret from the credential store.
 * @param name - The secret.
 * @returns Whether a stored secret was removed.
 */
export const deleteSecret = async (name: Secret): Promise<boolean> => {
  try {
    return await Bun.secrets.delete({ name, service: SERVICE });
  } catch (error) {
    return explainPlatformError(error);
  }
};

/** Removes the stored OAuth client and refresh token. */
export const clearOAuthSecrets = async (): Promise<void> => {
  await Promise.all(SECRETS.map(name => deleteSecret(name)));
};
