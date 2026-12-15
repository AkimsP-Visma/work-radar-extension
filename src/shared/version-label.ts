interface ManifestVersion {
  version: string;
  version_name?: string;
}

// version_name carries the build time, which tells two builds of one version apart.
export const versionLabel = ({ version, version_name }: ManifestVersion): string => `v${version_name ?? version}`;
