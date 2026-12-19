import { defineJourney } from '@stephook/protocol';

// The goal can report named fields of the response the page triggered. Nothing else leaves the page.
export default defineJourney({
  id: 'book-appointment',
  intent: 'create.appointment',
  title: 'Book an appointment',
  goal: {
    start: { marker: 'booking-form' },
    done: {
      response: {
        url: '/api/appointments',
        method: 'POST',
        status: 201,
        report: ['confirmationNumber'],
      },
    },
  },
  steps: [
    { fill: 'booking-date', schema: { type: 'string', format: 'date', description: 'The day' } },
    { confirm: 'book-submit' },
  ],
});
