'use client';

import { useEffect } from 'react';
import { Button } from '@veli-design/react/button';
import { Kbd } from '@veli-design/react/kbd';
import { Tooltip, TooltipTrigger } from '@veli-design/react/tooltip';

export type SiteFooterLanguageToggleProps = {
  /** The other language, named in its own script. `id` is its BCP 47 language tag. */
  targetLanguage: { id: string; label: string; dir?: 'ltr' | 'rtl' };
  onLanguageChange: (id: string) => void;
};

/** Mount in the shared page footer to keep the shortcut available across routes. */
export function SiteFooterLanguageToggle({
  targetLanguage: { id, label, dir = 'ltr' },
  onLanguageChange,
}: SiteFooterLanguageToggleProps) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      // macOS Option+T can report † instead of the logical key.
      const isLanguageKey =
        event.key.toLowerCase() === 't' || (event.key === '†' && event.code === 'KeyT');

      if (
        event.defaultPrevented ||
        event.repeat ||
        event.isComposing ||
        !event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.getModifierState('AltGraph') ||
        !isLanguageKey
      ) {
        return;
      }

      const target = event.composedPath()[0];
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || target.closest('input, textarea, select, [role="textbox"]'))
      ) {
        return;
      }

      event.preventDefault();
      onLanguageChange(id);
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [id, onLanguageChange]);

  return (
    <TooltipTrigger>
      <Button
        type="button"
        intent="secondary"
        appearance="ghost"
        size="sm"
        onPress={() => onLanguageChange(id)}
        // React Aria filters this attribute out before rendering the button.
        render={(props) => <button {...props} aria-keyshortcuts="Alt+T" />}
      >
        <span lang={id} dir={dir}>
          {label}
        </span>
      </Button>
      <Tooltip placement="top">
        <Kbd dir="ltr">Alt/Option+T</Kbd>
      </Tooltip>
    </TooltipTrigger>
  );
}
