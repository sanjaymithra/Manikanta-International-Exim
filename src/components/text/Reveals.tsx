import type { ElementType, ReactNode } from 'react';
import { useReveal } from '@/hooks/useReveal';

type RevealProps = {
  children: string;
  as?: ElementType;
  className?: string;
  label?: string;
};

function splitCharacters(text: string): ReactNode[] {
  return text.split(/(\s+)/).map((part, wordIndex) =>
    /^\s+$/.test(part) ? (
      part
    ) : (
      <span className="reveal-char-word" key={`char-word-${wordIndex}`}>
        {Array.from(part).map((character, characterIndex) => (
          <span className="reveal-mask reveal-character" key={`character-${wordIndex}-${characterIndex}`}>
            <span data-reveal-item="character">{character}</span>
          </span>
        ))}
      </span>
    ),
  );
}

export function RevealChars({ children, as: Tag = 'div', className = '', label }: RevealProps) {
  const root = useReveal<HTMLElement>('character');
  return (
    <Tag ref={root} className={`reveal-text reveal-characters ${className}`}>
      <span className="sr-only">{label ?? children} </span>
      <span aria-hidden="true" className="reveal-visual">
        {splitCharacters(children)}
      </span>
    </Tag>
  );
}
