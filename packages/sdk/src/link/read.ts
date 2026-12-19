/**
 * Reads a link to a journey from the address bar. A link carries its values after the `#`, each
 * under a name that starts with `sh.`, in either shape:
 *
 *   /book#sh.journey=book-table&sh.date=2027-03-01
 *   /#/book?sh.journey=book-table&sh.date=2027-03-01    (a site that routes with `#`)
 *
 * What follows the `#` is never sent to a server. This module is on every page, so it only reads:
 * the code that acts on a link loads when a journey is offered by link.
 */
import type { Link, LinkSource } from '../seams';

const PREFIX = 'sh.';

const decode = (text: string) => {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
};

/** Another site's frame: its address is not ours to read. */
const isFramed = () => {
  try {
    return window.top !== window && !window.top?.location.href;
  } catch {
    return true;
  }
};

/**
 * Takes the `sh.` names out of the address bar, and leaves the rest of it, and the history entry's
 * state, as the site's router put them.
 */
export function readLink(): Link | 'framed' | undefined {
  const hash = location.hash.slice(1);
  if (!hash.includes(PREFIX)) return undefined;
  const found: [string, string][] = [];
  const others = (list: string) =>
    list
      .split('&')
      .filter((pair) => {
        if (!pair.startsWith(PREFIX)) return true;
        const [name = '', ...value] = pair.slice(PREFIX.length).split('=');
        found.push([decode(name), decode(value.join('='))]);
        return false;
      })
      .join('&');
  const [route = '', ...query] = hash.split('?');
  const kept = [others(route), ...(query.length > 0 ? [others(query.join('?'))] : [])]
    .filter((part, index) => index === 0 || part !== '')
    .join('?');
  if (found.length === 0) return undefined;
  if (isFramed()) return 'framed';
  history.replaceState(
    history.state,
    '',
    location.pathname + location.search + (kept === '' ? '' : `#${kept}`),
  );
  const { journey, via, ...args } = Object.fromEntries(found);
  return journey === undefined ? undefined : { journey, via, args };
}

/** The link the page was opened with is read as this module loads, before a router can drop it. */
let opened = typeof location === 'undefined' ? undefined : readLink();

export const links: LinkSource = (listener) => {
  if (opened) listener(opened);
  opened = undefined;
  addEventListener('hashchange', () => {
    const link = readLink();
    if (link) listener(link);
  });
};
