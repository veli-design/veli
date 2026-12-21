import { Fragment, isValidElement, type ReactNode } from 'react';

export interface SignInContentProps {
  /** Application-owned identity with its own accessible name. */
  identity: ReactNode;
  title: string;
  description: string;
  /** Application-owned action, including pending, disabled and error feedback. */
  action: ReactNode;
  footer?: ReactNode;
}

export interface SignInDecorationProps {
  /** Optional, app-owned decoration. Do not pass focusable or interactive content. */
  background?: ReactNode;
}

function hasSlotContent(value: ReactNode): boolean {
  if (value == null || typeof value === 'boolean') return false;
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.some(hasSlotContent);
  if (isValidElement<{ children?: ReactNode }>(value) && value.type === Fragment) {
    return hasSlotContent(value.props.children);
  }
  return true;
}

export function SignInContent({
  identity,
  title,
  description,
  action,
  footer,
  heading: Heading = 'h1',
}: SignInContentProps & { heading?: 'h1' | 'h2' }) {
  return (
    <div
      className={`relative z-1 flex w-full max-w-[434px] flex-col items-center text-center ${Heading === 'h2' ? 'gap-14' : 'gap-10 md:gap-14'}`}
    >
      <div data-veli-sign-in-obstacle="identity" data-veli-sign-in-stagger="0">
        {identity}
      </div>
      <div className="flex w-full min-w-0 flex-col gap-6">
        <div
          data-veli-sign-in-obstacle="rect"
          data-veli-sign-in-stagger="1"
          className="bg-neutral-alpha-200 text-text-base-strong flex min-w-0 flex-col items-center gap-4 rounded-[40px] px-6 py-8 wrap-anywhere md:px-8"
        >
          <Heading className="type-title-2-semibold">{title}</Heading>
          <p className="type-body-md-regular">{description}</p>
        </div>
        <div
          className={`flex w-full min-w-0 flex-col items-center gap-4 ${Heading === 'h2' ? 'mt-4 md:mt-0' : ''}`}
        >
          <div data-veli-sign-in-obstacle="rect" data-veli-sign-in-stagger="2" className="w-full">
            {action}
          </div>
          {hasSlotContent(footer) && (
            <div
              data-veli-sign-in-obstacle="text"
              data-veli-sign-in-stagger="3"
              className="type-caption-regular text-text-base-subtle w-full wrap-anywhere"
            >
              {footer}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function SignInSurface({
  placement,
  children,
  background,
}: SignInDecorationProps & {
  placement: 'page' | 'overlay';
  children: ReactNode;
}) {
  return (
    <div
      data-veli-sign-in-surface=""
      data-veli-sign-in-placement={placement}
      className={
        placement === 'overlay'
          ? 'relative isolate flex min-h-[min(512px,calc(100dvh-24px))] flex-col items-center justify-center-safe gap-14 px-5 pt-[84px] pb-[max(40px,env(safe-area-inset-bottom))] md:h-full md:min-h-[min(520px,calc(100dvh-80px))] md:px-6 md:pt-24 md:pb-20'
          : 'bg-surface-base relative isolate flex min-h-[640px] flex-1 rounded-3xl flex-col items-center justify-center gap-14 px-5 py-[72px] md:py-[99px]'
      }
    >
      {hasSlotContent(background) && (
        <div
          aria-hidden="true"
          inert
          data-veli-sign-in-background=""
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden [border-radius:inherit] motion-reduce:hidden"
        >
          {background}
        </div>
      )}
      {children}
    </div>
  );
}

/** Full-page, server-renderable placement. The host owns back navigation. */
export function SignInPage({
  back,
  background,
  ...props
}: SignInContentProps & SignInDecorationProps & { back?: ReactNode }) {
  return (
    <SignInSurface placement="page" background={background}>
      {!hasSlotContent(back) ? (
        <SignInContent {...props} />
      ) : (
        // On tall desktop surfaces, keep the sign-in group centred independently
        // of Back. The last track can grow for long copy or variable-size actions.
        <div className="grid w-full justify-items-center gap-14 md:[@media(min-height:850px)]:flex-1 md:[@media(min-height:850px)]:grid-rows-[minmax(0,1fr)_auto_minmax(min-content,1fr)] md:[@media(min-height:850px)]:gap-0">
          <div className="flex w-full justify-center md:[@media(min-height:850px)]:row-start-2">
            <SignInContent {...props} />
          </div>
          <div
            data-veli-sign-in-obstacle="rect"
            data-veli-sign-in-stagger="4"
            className="relative z-1 md:[@media(min-height:850px)]:row-start-3 md:[@media(min-height:850px)]:mt-14 md:[@media(min-height:850px)]:self-end"
          >
            {back}
          </div>
        </div>
      )}
    </SignInSurface>
  );
}
