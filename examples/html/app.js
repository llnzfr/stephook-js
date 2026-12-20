// The page's own code. It knows nothing about StepHook: the markers in index.html are all it needs.
const form = document.querySelector('[data-stephook-key="visit-form"]');

document.querySelector('[data-stephook-key="review"]').addEventListener('click', () => {
  if (document.querySelector('[data-stephook-key="visit-confirm"]')) return;
  const day = document.querySelector('[data-stephook-key="day"]').value;
  const service = document.querySelector('[data-stephook-key="service"]').value;

  // The person confirms with the site's own buttons.
  const dialog = document.createElement('div');
  dialog.dataset.stephookKey = 'visit-confirm';
  dialog.innerHTML = `
    <p>Book ${service} for ${day}?</p>
    <button data-stephook-key="visit-confirm-approve">Yes, book it</button>
    <button data-stephook-key="visit-confirm-decline">No</button>`;
  form.after(dialog);

  dialog
    .querySelector('[data-stephook-key="visit-confirm-approve"]')
    .addEventListener('click', () => {
      dialog.remove();
      const done = document.createElement('p');
      done.dataset.stephookKey = 'booked';
      done.textContent = `Booked for ${day}.`;
      form.after(done);
    });
  dialog
    .querySelector('[data-stephook-key="visit-confirm-decline"]')
    .addEventListener('click', () => dialog.remove());
});
