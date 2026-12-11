import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  AvatarBadge,
  AvatarGroup,
  AvatarGroupCount,
} from '../avatar';
describe('Avatar', () => {
  it('renders a fallback when an image is unavailable and composes groups', () => {
    render(
      <AvatarGroup>
        <Avatar size="lg">
          <AvatarImage src="/missing.png" alt="Usuario" />
          <AvatarFallback>G</AvatarFallback>
          <AvatarBadge>✓</AvatarBadge>
        </Avatar>
        <AvatarGroupCount>+2</AvatarGroupCount>
      </AvatarGroup>,
    );
    expect(screen.getByText('G')).toBeVisible();
    expect(screen.getByText('+2')).toBeVisible();
  });
});
