// The page's own code. It knows nothing about StepHook: the markers in index.html are all it needs.
const form = document.querySelector('[data-stephook-key="visit-form"]');

const button = (key, label) => {
  const element = document.createElement('button');
  element.dataset.stephookKey = key;
  element.textContent = label;
  return element;
};

document.querySelector('[data-stephook-key="review"]').addEventListener('click', () => {
  if (document.querySelector('[data-stephook-key="visit-confirm"]')) return;
  const day = document.querySelector('[data-stephook-key="day"]').value;
  const service = document.querySelector('[data-stephook-key="service"]').value;

  // The person confirms with the site's own buttons.
  const dialog = document.createElement('div');
  dialog.dataset.stephookKey = 'visit-confirm';
  const question = document.createElement('p');
  question.textContent = `Book ${service} for ${day}?`;
  const approve = button('visit-confirm-approve', 'Yes, book it');
  const decline = button('visit-confirm-decline', 'No');
  dialog.append(question, approve, decline);
  form.after(dialog);

  approve.addEventListener('click', () => {
    dialog.remove();
    const done = document.createElement('p');
    done.dataset.stephookKey = 'booked';
    done.textContent = `Booked for ${day}.`;
    form.after(done);
  });
  decline.addEventListener('click', () => dialog.remove());
});
