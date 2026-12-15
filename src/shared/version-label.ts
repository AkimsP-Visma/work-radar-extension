const REPOSITORY_URL = 'https://github.com/AkimsP-Visma/work-radar-extension';
const RELEASES_URL = `${REPOSITORY_URL}/releases`;
const RELEASED_VERSION_PARTS = 4;

export const versionLabel = (version: string): string => `v${version}`;

// A released build's version ends in its build number and names its release tag; a local build has
// no such release, so it opens the list of releases.
export const releaseNotesUrl = (version: string): string =>
  version.split('.').length === RELEASED_VERSION_PARTS ? `${RELEASES_URL}/tag/v${version}` : RELEASES_URL;
