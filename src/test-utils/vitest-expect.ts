import { expect as base } from '@jest/globals';

/**
 * The website's tests run on Vitest, whose expect takes a message as a second argument.
 * Jest's does not, so the tests ported from the site use this one, which drops the message.
 */
export const expect = Object.assign((value: unknown, _message?: string) => base(value), base) as typeof base &
  ((value: unknown, message?: string) => ReturnType<typeof base>);
