import { createHash, createPublicKey } from 'node:crypto';

const ID_LENGTH = 32;
const ID_ALPHABET_START = 'a'.charCodeAt(0);

// Chrome derives the extension id from the public key: the first 128 bits of its SHA-256,
// written with the letters a-p instead of the hex digits 0-f.
export function extensionIdFromPrivateKey(privateKeyPem) {
  const publicKeyDer = createPublicKey(privateKeyPem).export({ type: 'spki', format: 'der' });
  const hex = createHash('sha256').update(publicKeyDer).digest('hex').slice(0, ID_LENGTH);
  return [...hex].map((digit) => String.fromCharCode(ID_ALPHABET_START + parseInt(digit, 16))).join('');
}

export function buildUpdatesXml({ extensionId, crxUrl, version }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<gupdate xmlns="http://www.google.com/update2/response" protocol="2.0">
  <app appid="${extensionId}">
    <updatecheck codebase="${crxUrl}" version="${version}" />
  </app>
</gupdate>
`;
}
