export interface SealedValue {
  iv: string;
  ciphertext: string;
}

const ALGORITHM = 'AES-GCM';
const KEY_LENGTH_BITS = 256;
const IV_LENGTH_BYTES = 12;

const toBase64 = (bytes: Uint8Array): string => btoa(String.fromCharCode(...bytes));

const fromBase64 = (text: string) => Uint8Array.from(atob(text), (character) => character.charCodeAt(0));

// Extractable so the key can be written to storage; the imported copy used for sealing is not.
export const generateSealKey = async (): Promise<JsonWebKey> => {
  const key = await crypto.subtle.generateKey({ name: ALGORITHM, length: KEY_LENGTH_BITS }, true, [
    'encrypt',
    'decrypt',
  ]);
  return crypto.subtle.exportKey('jwk', key);
};

const importSealKey = (jsonWebKey: JsonWebKey) =>
  crypto.subtle.importKey('jwk', jsonWebKey, ALGORITHM, false, ['encrypt', 'decrypt']);

export const seal = async (jsonWebKey: JsonWebKey, plaintext: string): Promise<SealedValue> => {
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH_BYTES));
  const ciphertext = await crypto.subtle.encrypt(
    { name: ALGORITHM, iv },
    await importSealKey(jsonWebKey),
    new TextEncoder().encode(plaintext),
  );
  return { iv: toBase64(iv), ciphertext: toBase64(new Uint8Array(ciphertext)) };
};

export const unseal = async (jsonWebKey: JsonWebKey, sealed: SealedValue): Promise<string> => {
  const plaintext = await crypto.subtle.decrypt(
    { name: ALGORITHM, iv: fromBase64(sealed.iv) },
    await importSealKey(jsonWebKey),
    fromBase64(sealed.ciphertext),
  );
  return new TextDecoder().decode(plaintext);
};
