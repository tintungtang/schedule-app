import { getNextCronRun } from './cron-expression';

describe('getNextCronRun', () => {
  it('returns the next matching minute for a stepped expression', () => {
    expect(
      getNextCronRun(
        '*/15 * * * *',
        new Date('2026-06-16T10:01:12.000Z'),
      ),
    ).toEqual(new Date('2026-06-16T10:15:00.000Z'));
  });

  it('supports lists and ranges', () => {
    expect(
      getNextCronRun(
        '0 9-17 * * 1,2,3,4,5',
        new Date('2026-06-16T17:00:00.000Z'),
      ),
    ).toEqual(new Date('2026-06-17T02:00:00.000Z'));
  });

  it('rejects malformed expressions', () => {
    expect(() => getNextCronRun('* * *')).toThrow(
      'Cron expression must contain exactly five fields.',
    );
  });
});
