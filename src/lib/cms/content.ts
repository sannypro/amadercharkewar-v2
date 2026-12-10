import manifest from './manifest.json';
export type ContentMap = Record<string, string>;
export const contentManifest = manifest;
export function resolveContent(values: ContentMap, key: string, fallback: string): string {
  return Object.prototype.hasOwnProperty.call(values, key) ? values[key] ?? fallback : fallback;
}
export function missingContentKeys(values: ContentMap): string[] {
  return manifest.filter(item => !Object.prototype.hasOwnProperty.call(values, item.key)).map(item => item.key);
}
export function insertMissingContent(existing: ContentMap, initial: ContentMap): ContentMap {
  return { ...initial, ...existing };
}