import type { z } from 'zod';
import type { profileFormSchema } from './schemas';

export type ProfileFormValues = z.infer<typeof profileFormSchema>;

export interface ProfileData {
  displayName: string;
  avatarPath?: string | null;
  avatarUrl?: string | null;
  emailInitial?: string;
  email?: string;
  emailConfirmed?: boolean;
  createdAt?: string | null;
}

export type UpdateProfileResult =
  | { status: 'success'; profile: ProfileData; warning?: string }
  | { status: 'unauthenticated'; message: string }
  | {
      status: 'error';
      message: string;
      fieldErrors?: Partial<Record<keyof ProfileFormValues, string[]>>;
    };
