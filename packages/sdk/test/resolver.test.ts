import type { JourneyData, SiteBundle } from '@stephook/protocol';
import { describe, expect, it } from 'vitest';
import { createResolver } from '../src/resolver';
import { file, killed, omit, quote } from './fakes';

const journey = quote as JourneyData;

function resolver(bundle?: SiteBundle, variants: Record<string, string> = {}) {
  return createResolver(journey, {
    bundle: () => bundle,
    variant: (name) => new Map(Object.entries(variants)).get(name),
  });
}

describe('the resolver', () => {
  const settings = file({ 'get-quote': { tool: { description: 'From settings' } } });

  it('takes the variant, then settings, then the tool text in the journey', () => {
    const variant = { 'get-quote.tool.description': 'From the variant' };
    expect(resolver(settings, variant).tool('description')).toEqual({
      value: 'From the variant',
      source: 'variant',
    });
    expect(resolver(settings).tool('description')).toEqual({
      value: 'From settings',
      source: 'settings',
    });
    expect(resolver().tool('description')).toEqual({ value: 'Get a quote', source: 'default' });
  });

  it('replaces each tool field on its own', () => {
    expect(resolver(settings).tool('name')).toEqual({ value: 'get_quote', source: 'default' });
    const named = file({ 'get-quote': { tool: { name: 'quote_me' } } });
    expect(resolver(named).tool('name')).toEqual({ value: 'quote_me', source: 'settings' });
    expect(resolver(named).tool('description').source).toBe('default');
  });

  // Never made from the id or the title, so neither can rename a tool.
  it('has no tool name or description when neither the journey nor settings give one', () => {
    const layers = { bundle: () => undefined, variant: () => undefined };
    const bare = omit(journey, 'tool');
    const untitled = createResolver({ ...bare, title: 'Get a price' }, layers);
    expect(untitled.tool('name')).toEqual({ value: undefined, source: 'default' });
    expect(untitled.tool('description')).toEqual({ value: undefined, source: 'default' });
  });

  it('exposes what settings say, then what the journey says, else nothing', () => {
    expect(resolver().expose()).toEqual({ value: ['webmcp'], source: 'default' });
    const hidden = file({ 'get-quote': { expose: [] } });
    expect(resolver(hidden).expose()).toEqual({ value: [], source: 'settings' });
    const layers = { bundle: () => undefined, variant: () => undefined };
    const observed = omit(journey, 'expose');
    expect(createResolver(observed, layers).expose()).toEqual({ value: [], source: 'default' });
  });

  it('resolves whether a confirmation is required', () => {
    expect(resolver().confirmRequired('share')).toEqual({ value: true, source: 'default' });
    expect(resolver().confirmRequired('remind')).toEqual({ value: false, source: 'default' });
    const off = file({ 'get-quote': { confirm: { share: { required: false } } } });
    expect(resolver(off).confirmRequired('share')).toEqual({ value: false, source: 'settings' });
  });

  it('asks for a confirmation it does not know', () => {
    expect(resolver().confirmRequired('missing').value).toBe(true);
  });

  it('is stopped by the site or by the journey', () => {
    expect(resolver().stopped()).toBe(false);
    expect(resolver(file()).stopped()).toBe(false);
    expect(resolver(file({}, killed)).stopped()).toBe(true);
    expect(resolver(file({}, { killed: { site: false, journeys: ['get-quote'] } })).stopped()).toBe(
      true,
    );
    expect(resolver(file({}, { killed: { site: false, journeys: ['other'] } })).stopped()).toBe(
      false,
    );
    expect(resolver(file({ 'get-quote': { enabled: false } })).stopped()).toBe(true);
  });

  it('does not read an inherited property as settings', () => {
    const odd = createResolver(
      { ...journey, id: 'constructor' },
      {
        bundle: () => file(),
        variant: () => undefined,
      },
    );
    expect(odd.stopped()).toBe(false);
    expect(odd.tool('description').source).toBe('default');
  });
});
