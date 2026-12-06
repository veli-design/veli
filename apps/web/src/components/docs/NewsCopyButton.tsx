import { useEffect, useRef, useState } from 'react';
import { Button } from '@veli-design/react/button';
import { CopyIcon } from '@phosphor-icons/react';

async function copyText(value: string) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // Fall back in embedded and restricted browsing contexts.
    }
  }
  const previouslyFocused = document.activeElement;
  const textarea = document.createElement('textarea');
  textarea.value = value;
  textarea.readOnly = true;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.append(textarea);
  textarea.select();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    textarea.remove();
    if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus({ preventScroll: true });
  }
}

export function NewsCopyButton({ markdown }: { markdown: string }) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle');
  const [copying, setCopying] = useState(false);
  const resetTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(resetTimer.current), []);

  async function copyNote() {
    window.clearTimeout(resetTimer.current);
    setCopying(true);
    const result = await copyText(markdown).catch(() => false);
    setCopyState(result ? 'copied' : 'error');
    setCopying(false);
    resetTimer.current = window.setTimeout(() => setCopyState('idle'), 2500);
  }

  return (
    <>
      <Button
        size="sm"
        intent="secondary"
        appearance="transparent"
        className="news-copy-button"
        onPress={copyNote}
        isPending={copying}
      >
        <CopyIcon size={16} aria-hidden="true" />
        {copyState === 'copied'
          ? 'Copied'
          : copyState === 'error'
            ? 'Try again'
            : 'Copy as Markdown'}
      </Button>
      <span className="sr-only" role="status">
        {copyState === 'copied'
          ? 'Update copied as Markdown'
          : copyState === 'error'
            ? 'Unable to copy the update'
            : ''}
      </span>
    </>
  );
}
