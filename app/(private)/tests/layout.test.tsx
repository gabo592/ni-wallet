import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { PropsWithChildren } from 'react';
import Layout, { metadata } from '../layout';
vi.mock('@/features/auth/ui/private-shell', () => ({
  PrivateShell: ({ children }: PropsWithChildren) => <div>{children}</div>,
}));
describe('private layout', () => {
  it('preserves children and prevents search indexing', () => {
    render(
      <Layout>
        <p>Contenido</p>
      </Layout>,
    );
    expect(screen.getByText('Contenido')).toBeVisible();
    expect(metadata.robots).toEqual({ index: false, follow: false });
  });
});
