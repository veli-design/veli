## Setup

Version 0.2.1 targets Veli React 0.23.0 and Tokens 0.12.0. Follow the [Veli setup guide](/docs/) for package installation, Tailwind and fonts. Configure the compatible Blocks registry and wrap the application in VeliProvider with the application language and theme.

```sh
corepack pnpm dlx @veli-design/cli init
corepack pnpm dlx @veli-design/cli add sign-in
```

The CLI installs the latest sign-in archive in the configured registry.

The same portable content is used by `SignInPage` and `SignInDialog`. The overlay is a desktop dialog and a mobile bottom sheet, composed from Veli Modal so focus, Escape, and dismissal stay with the primitive. The application chooses the presentation and handles the sign-in flow. No authentication, routes, application branding, or effects are bundled. The exported `SignInSurface` is also available when the host needs to show an alternate state, such as access being unavailable, without rendering a sign-in action.

## Content and controls

| Prop                                   | Type                                                        | What the consumer supplies                                                                                                 |
| -------------------------------------- | ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `identity`                             | `ReactNode`                                                 | A logo, wordmark, or app name. Give an image meaningful alternative text when it conveys the identity.                     |
| `title`, `description`                 | `string`                                                    | Plain translated text. The page uses an `h1`; the dialog uses an `h2` and takes its accessible name from the title.        |
| `action`                               | `ReactNode`                                                 | The actual sign-in link or button. The app owns the authentication URL or handler and pending, disabled, and error states. |
| `footer`                               | optional `ReactNode`                                        | A plain string, JSX with links, or a consumer component. Omit it to render no footer.                                      |
| `background`                           | optional `ReactNode`                                        | Decorative artwork behind the content. Omit it for the static default.                                                     |
| `back`                                 | optional `ReactNode`, page only                             | A link or button supplied and sized by the consumer.                                                                       |
| `isOpen`, `onOpenChange`, `closeLabel` | `boolean`, `(open: boolean) => void`, `string`; dialog only | Controlled open state, a callback for dismissal, and the translated accessible label for Close.                            |

The block does not ship provider-specific help or translations. Use your app's copy and choose the language and theme through `VeliProvider`. The layout and default footer typography are the same whether the footer is a string or a component.

```tsx
const content = {
  identity: <img src="/services.svg" alt="Example services" />,
  title: 'Sign in',
  description: 'Use your account to manage your applications.',
  action: (
    <Button as="a" href={signInUrl} size="lg" className="w-full">
      Continue
    </Button>
  ),
};

// A plain string works.
<SignInPage
  {...content}
  footer="Contact support if you need help."
  back={<a href="/">Return home</a>}
/>;

// Or supply your own help content, including a link.
<SignInDialog
  {...content}
  footer={
    <>
      Need help? <a href="/help">Read the sign-in guide.</a>
    </>
  }
  isOpen={open}
  onOpenChange={setOpen}
  closeLabel="Close sign-in"
/>;
```

## Decorative background

The background is inert, hidden from assistive technology, cannot intercept pointer input, and is hidden under reduced motion. Do not put controls or essential information in it. If it runs an animation, stop its work under reduced motion and clean up listeners and frames on unmount. Do not make sign-in content wait for decoration to load.

## Application routing

Keep a normal sign-in route for direct links and reloads. Reuse the same content props in the route and overlay. The block does not read the URL or navigate on its own.

### Next.js App Router

Combine [Parallel Routes](https://nextjs.org/docs/app/api-reference/file-conventions/parallel-routes) with [Intercepting Routes](https://nextjs.org/docs/app/api-reference/file-conventions/intercepting-routes). Render `SignInPage` at `app/signin/page.tsx` and `SignInDialog` at `app/@auth/(.)signin/page.tsx`. Render the `auth` slot alongside `children` in the shared layout. Return `null` from `app/@auth/default.tsx` for unmatched hard navigation, from `app/@auth/page.tsx` for client navigation to `/`, and from `app/@auth/[...catchAll]/page.tsx` for other client navigations that should clear the slot.

A client-side link to `/signin` intercepts the route as an overlay. Direct entry or refresh renders the full page. The intercepted client component can call `router.back()` when `onOpenChange(false)` fires and the app knows the overlay was opened by a history push.

### React Router

Keep `/signin` as a normal route. For an overlay, control the dialog locally or use a background-location pattern to retain the previous screen on in-app navigation. React Router also offers [Link masking](https://reactrouter.com/api/components/Link#mask) for supported client-side routing modes, but SSR does not respect the mask. History location state can survive refresh, so if refresh must always show the page, only honour that state when supported by an in-memory marker for a soft navigation in the current session. On direct entry or refresh, ignore stale background state and render the page. On dismiss, return to the known originating route.

### TanStack Start

Keep `/signin` as a normal route. To show a routed overlay, use [TanStack Router route masking](https://tanstack.com/router/latest/docs/guide/route-masking) with a dialog route, and mask its visible URL to `/signin`. Set `unmaskOnReload: true` when a refresh should resolve the visible URL as the full page. Use app-owned navigation on dismiss. A locally controlled overlay is also suitable if the address bar does not need to change.
