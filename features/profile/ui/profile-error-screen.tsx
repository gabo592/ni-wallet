'use client';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card';

interface ProfileErrorScreenProps {
  onRetry: () => void;
}

export function ProfileErrorScreen({ onRetry }: ProfileErrorScreenProps) {
  return (
    <Card id="profile-error" data-test-id="profile-error" className="max-w-3xl">
      <CardHeader>
        <CardTitle>No pudimos cargar tu perfil</CardTitle>
        <CardDescription>
          Revisa tu conexión e inténtalo de nuevo.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button
          id="profile-retry"
          data-test-id="profile-retry"
          onClick={onRetry}
        >
          Volver a intentar
        </Button>
      </CardContent>
    </Card>
  );
}
