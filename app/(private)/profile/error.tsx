'use client';

import { ProfileErrorScreen } from '@/features/profile/ui/profile-error-screen';

interface ProfileErrorProps {
  error: unknown;
  retry: () => void;
}

export default function ProfileError({ retry }: ProfileErrorProps) {
  return <ProfileErrorScreen onRetry={retry} />;
}
