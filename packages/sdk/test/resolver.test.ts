import type { JourneyData, Settings } from '@stephook/protocol';
import { describe, expect, it } from 'vitest';
import { createResolver } from '../src/resolver';
import { file, quote } from './fakes';

const journey = quote as JourneyData;
const key = 'get-quote.description';

function resolver(settings?: Settings, variants: Record<string, string> = {}) {
  return createResolver(journey, {
    settings: () => settings,
    variant: (name) => new Map(Object.entries(variants)).get(name),
  });
}

describe('the resolver', () => {
  const settings = file({ 'get-quote': { text: { [key]: 'From settings' } } });

  it('takes the variant, then settings, then the text in code', () => {
    expect(resolver(settings, { [key]: 'From the variant' }).resolve(key)).toEqual({
      value: 'From the variant',
      source: 'variant',
    });
    expect(resolver(settings).resolve(key)).toEqual({ value: 'From settings', source: 'settings' });
    expect(resolver().resolve(key)).toEqual({ value: 'Get a quote', source: 'default' });
  });

  it('resolves the texts of steps and arguments', () => {
    expect(resolver().resolve('get-quote.zip.description').value).toBe('ZIP code');
    expect(resolver().resolve('get-quote.share.text').value).toBe('Ask the person to confirm.');
  });

  it('has no value for a text the journey leaves out, or a key it does not have', () => {
    expect(resolver().resolve('get-quote.title')).toEqual({ value: undefined, source: 'default' });
    expect(resolver().resolve('toString').value).toBeUndefined();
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

  it('names the tool from settings, then from the journey, then from its id', () => {
    expect(resolver().toolName()).toEqual({ value: 'get_quote', source: 'default' });
    const layers = { settings: () => undefined, variant: () => undefined };
    const own = createResolver({ ...journey, title: 'Get a price', toolName: 'price_me' }, layers);
    expect(own.toolName()).toEqual({ value: 'price_me', source: 'default' });
    const named = file({ 'get-quote': { toolName: 'quote_me' } });
    expect(resolver(named).toolName()).toEqual({ value: 'quote_me', source: 'settings' });
  });

  it('is stopped by the site or by the journey', () => {
    expect(resolver().stopped()).toBe(false);
    expect(resolver(file()).stopped()).toBe(false);
    expect(resolver(file({}, { paused: true })).stopped()).toBe(true);
    expect(resolver(file({ 'get-quote': { enabled: false } })).stopped()).toBe(true);
  });

  it('does not read an inherited property as settings', () => {
    const odd = createResolver(
      { ...journey, id: 'constructor' },
      {
        settings: () => file(),
        variant: () => undefined,
      },
    );
    expect(odd.stopped()).toBe(false);
    expect(odd.resolve('constructor.description').source).toBe('default');
  });
});
