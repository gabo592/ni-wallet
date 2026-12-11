import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card';

export function HomeScreen() {
  return (
    <>
      <div>
        <p className="mb-2 text-sm text-muted-foreground">
          Tu espacio personal
        </p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Te damos la bienvenida
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Un nuevo comienzo para tus finanzas.
        </p>
      </div>
      <Card id="home-welcome" data-test-id="home-welcome" className="max-w-3xl">
        <CardHeader>
          <CardTitle>Todo empieza aquí</CardTitle>
          <CardDescription>
            Este será el hogar de tu información financiera.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed text-muted-foreground">
            A medida que incorporemos nuevas herramientas, las encontrarás en el
            menú lateral.
          </p>
        </CardContent>
      </Card>
    </>
  );
}
