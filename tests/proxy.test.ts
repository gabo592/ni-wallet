// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';
import { updateSession } from '@/lib/supabase/proxy';
import { proxy, config } from '../proxy';

vi.mock('@/lib/supabase/proxy', () => ({ updateSession: vi.fn() }));

describe('proxy', () => {
  it('returns the session response without losing cookies or headers', async () => {
    const request = new NextRequest('https://wallet.example/dashboard');
    const response = NextResponse.next();
    vi.mocked(updateSession).mockResolvedValue(response);
    expect(await proxy(request)).toBe(response);
    expect(updateSession).toHaveBeenCalledWith(request);
    expect(config.matcher).toEqual(['/dashboard/:path*', '/auth/:path*']);
  });
});
