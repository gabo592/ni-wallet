import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Layout, { metadata } from '../layout';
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
