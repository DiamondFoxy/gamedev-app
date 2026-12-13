import type { Path, Term } from "./model";
export type CatalogMetadata = { paths: Path[]; glossary: Term[] };
const snapshot = "catalog-metadata";
export function cacheCatalog(value: CatalogMetadata) {
  try {
    localStorage.setItem(snapshot, JSON.stringify(value));
  } catch {
    /* Browsing still works when the browser disables storage. */
  }
}
export function cachedCatalog(): CatalogMetadata | null {
  try {
    const text = localStorage.getItem(snapshot);
    return text ? (JSON.parse(text) as CatalogMetadata) : null;
  } catch {
    return null;
  }
}
