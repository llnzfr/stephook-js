/** Every event a test hears is checked against the published format, as StepHook would check it. */
import { validateEvent } from '@stephook/protocol/validate';

/** Throws for the first event that StepHook would refuse. */
export function expectValid(events: readonly unknown[]) {
  for (const event of events) {
    // What was thrown stays on the page: it is not sent.
    const sent = { ...(event as Record<string, unknown>) };
    delete sent.error;
    const checked = validateEvent(sent);
    if (!checked.ok) {
      const problems = checked.errors.map(({ path, message }) => `${path}: ${message}`).join(' ');
      throw new Error(
        `An event does not match the event format. ${problems} ${JSON.stringify(sent)}`,
      );
    }
  }
}
