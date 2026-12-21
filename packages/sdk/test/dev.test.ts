import { defineJourney } from '@stephook/protocol';
import { describe, expect, it } from 'vitest';
import { exampleArgs, exampleLink, promptFor } from '../src/dev/overlay';

const journey = defineJourney({
  id: 'book-visit',
  title: 'Book a visit',
  intent: 'create.appointment',
  expose: ['url'],
  start: '/book',
  goal: { start: { marker: 'form' }, done: { marker: 'booked' } },
  steps: [
    { fill: 'day', schema: { type: 'string', examples: ['2027-03-01'] } },
    { choose: 'service', schema: { type: 'string', enum: ['cut', 'colour'] } },
    { fill: 'guests', schema: { type: 'integer' } },
    { fill: 'password', schema: { type: 'string', format: 'password' } },
    { confirm: 'book' },
  ],
});

describe('the overlay helpers', () => {
  it('start from each argument\u2019s example, choice or type', () => {
    expect(exampleArgs(journey)).toEqual({
      day: '2027-03-01',
      service: 'cut',
      guests: 1,
      password: '',
    });
  });

  it('write a link that never carries a password, in either shape', () => {
    const args = { day: '2027-03-01', service: 'cut', guests: 2, password: 'hunter2' };
    expect(exampleLink(journey, args, 'http://localhost:5173')).toBe(
      'http://localhost:5173/book#sh.journey=book-visit&sh.day=2027-03-01&sh.service=cut&sh.guests=2',
    );
    expect(exampleLink(journey, args, 'http://localhost:5173', 'hash-route')).toBe(
      'http://localhost:5173/#/book?sh.journey=book-visit&sh.day=2027-03-01&sh.service=cut&sh.guests=2',
    );
  });

  it('write a prompt from fixed text and the journey\u2019s fields', () => {
    const brief = promptFor(
      journey,
      { day: '2027-03-01' },
      { briefUrl: 'http://localhost:5173/steps/visits' },
    );
    expect(brief).toContain('Read http://localhost:5173/steps/visits.');
    expect(brief).toContain('Use it to do this task: Book a visit.');
    expect(brief).toContain('- day: "2027-03-01"');
    expect(brief).toContain('I will confirm it myself on the page.');

    const link = promptFor(
      journey,
      {},
      { link: 'http://localhost:5173/book#sh.journey=book-visit' },
    );
    expect(link.split('\n')[0]).toBe(
      'Open http://localhost:5173/book#sh.journey=book-visit to do this task: Book a visit.',
    );

    const tool = promptFor(journey, { day: 'x' }, { toolName: 'book_visit' });
    expect(tool).toContain('call the WebMCP tool book_visit');
  });
});
