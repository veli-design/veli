import { useState, type ReactNode } from 'react';
import { Avatar } from '@veli-design/react/avatar';
import { Tooltip, TooltipTrigger } from '@veli-design/react/tooltip';
import { Focusable } from 'react-aria-components';

interface Contributor {
  name: string;
  avatar?: string;
}

function ContributorAvatar({
  name,
  children,
  isCount = false,
}: {
  name: string;
  children: ReactNode;
  isCount?: boolean;
}) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <TooltipTrigger delay={0} isOpen={isOpen} onOpenChange={setIsOpen}>
      <Focusable>
        <button
          type="button"
          className={
            isCount
              ? 'news-avatar-trigger news-avatar-count bg-avatar-neutral'
              : 'news-avatar-trigger'
          }
          aria-label={name}
          onMouseEnter={() => setIsOpen(true)}
          onMouseLeave={() => setIsOpen(false)}
          onFocus={() => setIsOpen(true)}
          onClick={() => setIsOpen(true)}
          onBlur={() => setIsOpen(false)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setIsOpen(false);
          }}
        >
          {children}
        </button>
      </Focusable>
      <Tooltip placement="top">{name}</Tooltip>
    </TooltipTrigger>
  );
}

export function NewsContributorAvatars({ contributors }: { contributors: Contributor[] }) {
  const visible = contributors.slice(0, 5);
  const remaining = contributors.slice(5);

  return (
    <div className="news-avatars" role="group" aria-label="Contributors">
      {visible.map(({ name, avatar }) => (
        <ContributorAvatar key={name} name={name}>
          <Avatar
            size="28"
            type={avatar ? 'image' : 'initials'}
            src={avatar}
            alt=""
            appearance="neutral"
            initials={name}
            aria-hidden="true"
          />
        </ContributorAvatar>
      ))}
      {remaining.length > 0 && (
        <ContributorAvatar isCount name={remaining.map(({ name }) => name).join(', ')}>
          +{remaining.length}
        </ContributorAvatar>
      )}
    </div>
  );
}
