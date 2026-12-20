import { it, expect, describe } from 'vitest';
import { Constants } from '@/lib/supabase/types';
import { icons, colors } from '../category-styles';
describe('category styles', () => {
  it('maps all database choices', () => {
    expect(Object.keys(icons)).toEqual([
      ...Constants.public.Enums.category_icon,
    ]);
    expect(Object.keys(colors)).toEqual([
      ...Constants.public.Enums.category_color,
    ]);
  });
});
