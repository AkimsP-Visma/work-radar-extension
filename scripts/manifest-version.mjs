import { readFileSync, writeFileSync } from 'node:fs';

const BASE_VERSION_PATTERN = /^\d+\.\d+\.\d+$/;
const BUILD_NUMBER_PATTERN = /^\d+$/;
// Chrome rejects any version part above this.
const MAX_VERSION_PART = 65535;

// Chrome updates only to a higher version, so each build gets its own fourth part.
export function releaseVersion(baseVersion, buildNumber) {
  if (!BASE_VERSION_PATTERN.test(baseVersion)) {
    throw new Error(`The version "${baseVersion}" must have three parts, like 1.2.3.`);
  }
  const isValidBuildNumber =
    BUILD_NUMBER_PATTERN.test(buildNumber ?? '') && Number(buildNumber) <= MAX_VERSION_PART;
  if (!isValidBuildNumber) {
    throw new Error(`The build number "${buildNumber}" must be a whole number up to ${MAX_VERSION_PART}.`);
  }
  return `${baseVersion}.${Number(buildNumber)}`;
}

// Chrome shows version_name on the extension card, so it tells two builds of one version apart.
export function buildVersionName(baseVersion, builtAt) {
  const stamp = builtAt.toISOString().replace(/[-:]/g, '').slice(0, 13);
  return `${baseVersion}-${stamp}`;
}

export function stampManifest(manifestPath, fields) {
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  writeFileSync(manifestPath, `${JSON.stringify({ ...manifest, ...fields }, null, 2)}\n`);
}

export function stampManifestFromPackage(packageJsonPath, manifestPath, builtAt) {
  const { version } = JSON.parse(readFileSync(packageJsonPath, 'utf8'));
  stampManifest(manifestPath, { version, version_name: buildVersionName(version, builtAt) });
}
