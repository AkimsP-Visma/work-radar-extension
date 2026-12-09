export function releaseVersion(baseVersion: string, buildNumber: string | undefined): string;
export function buildVersionName(baseVersion: string, builtAt: Date): string;
export function stampManifest(manifestPath: string, fields: Record<string, string>): void;
export function stampManifestFromPackage(packageJsonPath: string, manifestPath: string, builtAt: Date): void;
