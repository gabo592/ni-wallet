import { describe, expect, it } from 'vitest';
import { historyWindow } from '../card-history';

describe('card history date windows', () => {
  it('does not link to months, weeks or cutoffs before the supported calendar boundary', () => {
    expect(
      historyWindow({ anchor: '0001-01-08' }, '2027-01-07', null),
    ).toMatchObject({ previous: null });
    expect(
      historyWindow(
        { period: 'week', anchor: '0001-01-08' },
        '2027-01-07',
        null,
      ),
    ).toMatchObject({ previous: null });
    expect(
      historyWindow(
        { view: 'statements', cycle: '0001-02' },
        '2027-01-07',
        '2026-12-06',
      ),
    ).toMatchObject({ cycle: { start: '0001-01-06', previous: null } });
  });

  it('uses calendar months and Monday-based weeks through the profile date', () => {
    expect(historyWindow({}, '2027-01-01', null)).toMatchObject({
      period: 'month',
      start: '2027-01-01',
      end: '2027-01-01',
    });
    expect(historyWindow({ period: 'week' }, '2027-01-01', null)).toMatchObject(
      {
        period: 'week',
        start: '2026-12-28',
        end: '2027-01-01',
      },
    );
  });

  it('navigates full previous months and weeks', () => {
    expect(
      historyWindow({ anchor: '2028-02-12' }, '2028-03-10', null),
    ).toMatchObject({
      start: '2028-02-01',
      end: '2028-02-29',
      next: '2028-03-01',
    });
    expect(
      historyWindow(
        { period: 'week', anchor: '2027-01-02' },
        '2027-01-07',
        null,
      ),
    ).toMatchObject({
      start: '2026-12-28',
      end: '2027-01-03',
      next: '2027-01-04',
    });
  });

  it('accepts an inclusive one-day custom range and rejects invalid or future dates', () => {
    expect(
      historyWindow(
        { period: 'custom', from: '2026-12-31', to: '2026-12-31', page: '2' },
        '2027-01-01',
        null,
      ),
    ).toMatchObject({
      period: 'custom',
      start: '2026-12-31',
      end: '2026-12-31',
      invalid: false,
      page: 2,
    });
    for (const to of ['2026-12-30', '2027-01-02', '2026-12-32']) {
      expect(
        historyWindow(
          { period: 'custom', from: '2026-12-31', to },
          '2027-01-01',
          null,
        ),
      ).toMatchObject({ invalid: true });
    }
  });

  it('uses consecutive cutoffs across year boundaries and identifies the open cycle', () => {
    const cutoff = '2026-12-06';
    expect(
      historyWindow({ view: 'statements' }, '2027-01-05', cutoff),
    ).toMatchObject({
      cycle: {
        start: '2026-12-06',
        close: '2027-01-06',
        end: '2027-01-05',
        open: true,
      },
    });
    expect(
      historyWindow({ view: 'statements' }, '2027-01-06', cutoff),
    ).toMatchObject({
      cycle: { close: '2027-01-06', end: '2027-01-06', open: false },
    });
    expect(
      historyWindow({ view: 'statements' }, '2027-01-07', cutoff),
    ).toMatchObject({
      cycle: { start: '2027-01-06', close: '2027-02-06', previous: '2027-01' },
    });
  });

  it('clamps short months independently and requires a configured cutoff', () => {
    expect(
      historyWindow(
        { view: 'statements', cycle: '2028-02' },
        '2028-04-01',
        '2027-12-31',
      ),
    ).toMatchObject({
      cycle: { start: '2028-01-31', close: '2028-02-29', next: '2028-03' },
    });
    expect(
      historyWindow({ view: 'statements' }, '2028-04-01', null),
    ).toMatchObject({ cycle: null });
  });
});
