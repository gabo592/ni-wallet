import { describe, it, expect, vi } from 'vitest';
import { fetchOfficialRate, storeOfficialRate } from '../bcn';
vi.mock('next/cache', () => ({ cacheLife: vi.fn() }));
vi.mock('@/lib/supabase/config', () => ({
  getSupabaseConfig: () => ({ url: 'http://localhost' }),
}));
const { send, end } = vi.hoisted(() => ({ send: vi.fn(), end: vi.fn() }));
vi.mock('node:https', () => ({ request: send }));
describe('BCN SOAP adapter', () => {
  it('sends just the date and parses an exact positive decimal', async () => {
    const responses = [
      '<RecuperaTC_DiaResult>36.624300</RecuperaTC_DiaResult>',
      'fault',
      'offline',
      'x'.repeat(17000),
    ];
    send.mockImplementation((_url, options, cb) => {
      expect(options.method).toBe('POST');
      expect(options.rejectUnauthorized).not.toBe(false);
      const text = responses.shift();
      cb({
        statusCode: text === 'offline' ? 503 : 200,
        setEncoding: vi.fn(),
        async *[Symbol.asyncIterator]() {
          yield text;
        },
      });
      return { on: vi.fn(), end };
    });
    expect(await fetchOfficialRate('2025-01-15')).toBe('36.6243');
    expect(end.mock.calls[0][0]).toContain(
      '<Ano>2025</Ano><Mes>1</Mes><Dia>15</Dia>',
    );
    await expect(fetchOfficialRate('2025-01-15')).rejects.toThrow();
    await expect(fetchOfficialRate('2025-01-15')).rejects.toThrow();
    await expect(fetchOfficialRate('2025-01-15')).rejects.toThrow();
  });
  it('writes only public observations when configured', async () => {
    const send = vi
      .fn()
      .mockResolvedValueOnce({ ok: true })
      .mockResolvedValueOnce({ ok: false });
    vi.stubGlobal('fetch', send);
    vi.stubEnv('BCN_CACHE_WRITE_KEY', undefined);
    await storeOfficialRate('2025-01-15', '36.6243');
    expect(send).not.toHaveBeenCalled();
    vi.stubEnv('BCN_CACHE_WRITE_KEY', 'fixture');
    await storeOfficialRate('2025-01-15', '36.6243');
    expect(JSON.parse(send.mock.calls[0][1].body)).toEqual({
      rate_date: '2025-01-15',
      rate: '36.6243',
    });
    await expect(storeOfficialRate('2025-01-15', '36.6243')).rejects.toThrow();
  });
});
