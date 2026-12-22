/**
 * Which variant of an experiment a visit reads: drawn once, evenly, and kept in the tab's
 * `sessionStorage` so an agent reads the same words on the next page. What is kept is the
 * variant's own id, never one for the visitor. Where storage is blocked it is kept for the page.
 */
export function createDraw(): (journeyId: string, variants: readonly string[]) => string {
  const drawn = new Map<string, string>();
  return (journeyId, variants) => {
    const key = `stephook.variant.${journeyId}`;
    let id = drawn.get(key);
    try {
      id ??= sessionStorage.getItem(key) ?? undefined;
    } catch {
      // Blocked: the page remembers.
    }
    // Another experiment's variant, or none yet.
    if (id === undefined || !variants.includes(id)) {
      id = variants[Math.floor(Math.random() * variants.length)]!;
      try {
        sessionStorage.setItem(key, id);
      } catch {
        // The same.
      }
    }
    drawn.set(key, id);
    return id;
  };
}
