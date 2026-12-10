import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  Field,
  FieldSet,
  FieldLegend,
  FieldGroup,
  FieldContent,
  FieldLabel,
  FieldTitle,
  FieldDescription,
  FieldSeparator,
  FieldError,
} from '../field';
describe('Field', () => {
  it('groups labeled inputs with legends, descriptions and titles', () => {
    render(
      <FieldSet>
        <FieldLegend>Datos</FieldLegend>
        <FieldGroup>
          <Field>
            <FieldContent>
              <FieldLabel htmlFor="name">Nombre</FieldLabel>
              <input id="name" aria-describedby="hint" />
              <FieldDescription id="hint">Tu nombre</FieldDescription>
              <FieldTitle>Perfil</FieldTitle>
            </FieldContent>
          </Field>
        </FieldGroup>
      </FieldSet>,
    );
    expect(screen.getByRole('group', { name: 'Datos' })).toBeVisible();
    expect(screen.getByLabelText('Nombre')).toHaveAccessibleDescription(
      'Tu nombre',
    );
    expect(screen.getByText('Perfil')).toBeVisible();
    expect(document.querySelector('[data-slot="field"]')).toHaveAttribute(
      'data-orientation',
      'vertical',
    );
  });
  it.each(['horizontal', 'responsive'] as const)(
    'supports %s orientation',
    (orientation) => {
      render(
        <Field orientation={orientation} data-testid="field">
          <FieldLegend variant="label">Datos</FieldLegend>
        </Field>,
      );
      expect(screen.getByTestId('field')).toHaveAttribute(
        'data-orientation',
        orientation,
      );
      expect(screen.getByText('Datos')).toHaveAttribute(
        'data-variant',
        'label',
      );
    },
  );
  it('supports separators with or without content', () => {
    const { rerender } = render(<FieldSeparator data-testid="separator" />);
    expect(screen.getByTestId('separator')).toHaveAttribute(
      'data-content',
      'false',
    );
    rerender(<FieldSeparator data-testid="separator">O bien</FieldSeparator>);
    expect(screen.getByTestId('separator')).toHaveAttribute(
      'data-content',
      'true',
    );
    expect(screen.getByText('O bien')).toBeVisible();
  });
  describe('errors', () => {
    it('prioritizes explicit children over error messages', () => {
      render(
        <FieldError errors={[{ message: 'ignored' }]}>
          Personalizado
        </FieldError>,
      );
      expect(screen.getByRole('alert')).toHaveTextContent('Personalizado');
      expect(screen.queryByText('ignored')).not.toBeInTheDocument();
    });
    it.each([undefined, [], [undefined], [{}]])(
      'renders nothing without messages: %s',
      (errors) => {
        const { container } = render(<FieldError errors={errors} />);
        expect(container).toBeEmptyDOMElement();
      },
    );
    it('deduplicates messages and ignores absent messages in a list', () => {
      render(
        <FieldError
          errors={[
            { message: 'Primero' },
            { message: 'Primero' },
            undefined,
            {},
            { message: 'Segundo' },
          ]}
        />,
      );
      expect(screen.getAllByRole('listitem')).toHaveLength(2);
      expect(screen.getByRole('alert')).toHaveTextContent('PrimeroSegundo');
    });
    it('renders one unique error without a list', () => {
      render(
        <FieldError errors={[{ message: 'Error' }, { message: 'Error' }]} />,
      );
      expect(screen.getByRole('alert')).toHaveTextContent('Error');
      expect(screen.queryByRole('list')).not.toBeInTheDocument();
    });
  });
});
