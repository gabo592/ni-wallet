import { ModeToggle } from '@/components/common/mode-toggle';

export default function Home() {
  return (
    <>
      <header id="app-header" data-test-id="app-header">
        <ModeToggle />
      </header>
      <main id="app-main" data-test-id="app-main"></main>
    </>
  );
}
