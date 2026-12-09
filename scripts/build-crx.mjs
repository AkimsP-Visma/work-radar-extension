#!/usr/bin/env node
// Packs dist/ into a signed CRX and writes the files GitHub Pages serves to Chrome:
// pages/work-radar.crx, pages/updates.xml and a small index page.
// Needs CRX_PRIVATE_KEY (the PEM private key) and BUILD_NUMBER in the environment.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ChromeExtension from 'crx';
import { releaseVersion, stampManifest } from './manifest-version.mjs';
import { buildUpdatesXml, extensionIdFromPrivateKey } from './crx-release.mjs';

// The installer scripts pin this id in the Chrome policy. A different key would publish an
// extension nobody can update to, so a mismatch stops the build.
const EXPECTED_EXTENSION_ID = 'hjhmehpmjmfcnbofhmnnnhejchcijdbn';
const PAGES_BASE_URL = 'https://akimsp-visma.github.io/work-radar-extension';
const CRX_FILE_NAME = 'work-radar.crx';

const repositoryRoot = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const outputDirectory = join(repositoryRoot, 'pages');

const privateKeyPem = process.env.CRX_PRIVATE_KEY;
if (!privateKeyPem) {
  console.error('CRX_PRIVATE_KEY is not set.');
  process.exit(1);
}

const extensionId = extensionIdFromPrivateKey(privateKeyPem);
if (extensionId !== EXPECTED_EXTENSION_ID) {
  console.error(`The key gives extension id ${extensionId}, expected ${EXPECTED_EXTENSION_ID}.`);
  process.exit(1);
}

const { version: baseVersion } = JSON.parse(readFileSync(join(repositoryRoot, 'package.json'), 'utf8'));
const version = releaseVersion(baseVersion, process.env.BUILD_NUMBER);
stampManifest(join(repositoryRoot, 'dist', 'manifest.json'), { version });

const extension = new ChromeExtension({ privateKey: Buffer.from(privateKeyPem, 'utf8') });
await extension.load(join(repositoryRoot, 'dist'));
const crxBuffer = await extension.pack();

mkdirSync(outputDirectory, { recursive: true });
writeFileSync(join(outputDirectory, CRX_FILE_NAME), crxBuffer);
writeFileSync(
  join(outputDirectory, 'updates.xml'),
  buildUpdatesXml({ extensionId, crxUrl: `${PAGES_BASE_URL}/${CRX_FILE_NAME}`, version }),
);
writeFileSync(
  join(outputDirectory, 'index.html'),
  `<!doctype html><meta charset="utf-8"><title>Work Radar</title><h1>Work Radar</h1><p>Version ${version}. Install instructions are in the <a href="https://github.com/AkimsP-Visma/work-radar-extension#install">README</a>.</p>\n`,
);

console.log(`Built ${CRX_FILE_NAME} ${version} for extension ${extensionId}`);
