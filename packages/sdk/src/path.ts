/** Whether a path is the page a journey names: `*` stands for one segment, a last `/` counts for nothing. */
export function isPath(pattern: string, path: string): boolean {
  const trim = (each: string) => each.replace(/\/+$/, '');
  const source = trim(pattern)
    .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\*/g, '[^/]+');
  return new RegExp(`^${source}$`).test(trim(path));
}
