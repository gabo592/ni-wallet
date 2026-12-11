import { PropsWithChildren } from 'react';

export function MainContainer(props: PropsWithChildren) {
  return (
    <main
      id="main-container"
      data-test-id="main-container"
      className="flex flex-col items-center gap-8 p-4"
    >
      {props.children}
    </main>
  );
}
