import { createHash, createPublicKey } from 'node:crypto';

const ID_LENGTH = 32;
const ID_ALPHABET_START = 'a'.charCodeAt(0);
const PAGES_BASE_URL = 'https://akimsp-visma.github.io/work-radar-extension';

export const CRX_FILE_NAME = 'work-radar.crx';
export const UPDATES_FILE_NAME = 'updates.xml';
export const CRX_URL = `${PAGES_BASE_URL}/${CRX_FILE_NAME}`;
const UPDATES_URL = `${PAGES_BASE_URL}/${UPDATES_FILE_NAME}`;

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

// Chrome uses the policy's feed only for the first install and the manifest's update_url for every
// update after it. Without update_url it asks the Chrome Web Store, which does not know this id.
// version_name is set too: Chrome shows it on the extension card in place of the version, and the build time the
// Vite build wrote there says nothing about which release is installed.
export function releaseManifestFields(version) {
  return { version, version_name: version, update_url: UPDATES_URL };
}
