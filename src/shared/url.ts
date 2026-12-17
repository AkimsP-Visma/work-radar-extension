export const withoutTrailingSlash = (url: string): string => url.replace(/\/+$/, '');

const WEB_PROTOCOLS = new Set(['https:', 'http:']);

// Addresses from external data are opened only when they are web addresses, never javascript: or similar.
export const isWebAddress = (address: string): boolean => {
  try {
    return WEB_PROTOCOLS.has(new URL(address).protocol);
  } catch {
    return false;
  }
};
