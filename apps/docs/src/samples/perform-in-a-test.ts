import { stephook } from '@stephook/sdk/browser';

// In a test that runs in the page: do the steps of a journey, by its id.
const call = stephook
  .journey('book-visit')
  .perform({ day: '2027-03-01', service: 'cut' }, { channel: 'test' });

// The call waits at the journey's `confirm`. Only the page's own control answers it.
document.querySelector<HTMLElement>('[data-stephook-key="book-approve"]')?.click();

const { status, goal, results, error } = await call;
console.assert(status === 'completed' && goal === 'met', error?.message);
console.info('Booked with reference', results?.reference);
