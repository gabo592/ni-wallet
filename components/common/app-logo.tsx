import { ComponentProps } from 'react';

import Image from 'next/image';
import Logo from '@/public/images/logo.png';

interface AppLogoProps {
  width?: ComponentProps<typeof Image>['width'];
  height?: ComponentProps<typeof Image>['height'];
}

export function AppLogo(props: AppLogoProps) {
  return (
    <Image src={Logo} alt="Logo" width={props.width} height={props.height} />
  );
}
