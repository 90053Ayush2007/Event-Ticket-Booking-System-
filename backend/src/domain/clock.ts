/**
 * Clock abstraction allowing deterministic time injection during unit and integration tests.
 */
export interface Clock {
  now(): Date;
}

export class SystemClock implements Clock {
  now(): Date {
    return new Date();
  }
}
