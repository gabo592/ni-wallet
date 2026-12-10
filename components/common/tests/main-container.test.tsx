import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MainContainer } from '../main-container';
describe('MainContainer', () => {
  it('renders content inside the main landmark', () => {
    render(
      <MainContainer>
        <h1>Contenido</h1>
      </MainContainer>,
    );
    expect(screen.getByRole('main')).toContainElement(
      screen.getByRole('heading'),
    );
  });
});
