'use client';

import { useSyncExternalStore } from 'react';
import { Modal } from '@veli-design/react/modal';
import {
  SignInContent,
  SignInSurface,
  type SignInContentProps,
  type SignInDecorationProps,
} from './sign-in';

export type SignInDialogProps = SignInContentProps &
  SignInDecorationProps & {
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    closeLabel: string;
  };

// Match the md layout breakpoint without overriding the icon button's dimensions.
const desktopQuery = '(min-width: 768px)';
function subscribeToDesktop(callback: () => void) {
  const media = window.matchMedia(desktopQuery);
  media.addEventListener('change', callback);
  return () => media.removeEventListener('change', callback);
}
const isDesktop = () => window.matchMedia(desktopQuery).matches;
const serverIsDesktop = () => false;

/** The same content in a desktop dialog or mobile sheet, managed by Veli Modal. */
export function SignInDialog({
  isOpen,
  onOpenChange,
  closeLabel,
  background,
  ...props
}: SignInDialogProps) {
  const desktop = useSyncExternalStore(subscribeToDesktop, isDesktop, serverIsDesktop);
  return (
    <Modal
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      isDismissable
      size="full"
      aria-label={props.title}
      overlayClassName="items-end bg-black/50 p-0 md:items-center md:p-10"
      className="bg-surface-raised max-h-[calc(100dvh-24px)] max-w-none rounded-t-[32px] rounded-b-none md:h-full md:max-h-full md:rounded-[40px] [&>[role=dialog]]:h-full [&>[role=dialog]]:p-0"
    >
      <SignInSurface placement="overlay" background={background}>
        <Modal.CloseButton
          aria-label={closeLabel}
          data-veli-sign-in-obstacle="rect"
          // Match the source: initial focus is on the visible dismissal control.
          // eslint-disable-next-line jsx-a11y/no-autofocus
          autoFocus
          intent="secondary"
          appearance="transparent"
          iconVariant="prominent"
          size={desktop ? 'lg' : 'md'}
          className="absolute end-4 top-5 md:top-4"
        />
        <SignInContent {...props} heading="h2" />
      </SignInSurface>
    </Modal>
  );
}
