export function Quote({ plans }: { plans: { slug: string }[] }) {
  return (
    <form data-stephook-key="quote-form">
      <input data-stephook-key={'zip-code'} name="zip" />
      <ul>
        {plans.map((plan) => (
          <li key={plan.slug} data-stephook-key="plan" data-stephook-value={plan.slug}>
            {plan.slug}
          </li>
        ))}
      </ul>
      <button data-stephook-key={`continue`}>Continue</button>
      <span data-stephook-key={dynamicKey} />
      <span data-stephook-key={`row-${id}`} />
    </form>
  );
}
