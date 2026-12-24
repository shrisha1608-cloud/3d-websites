import type { ReactNode } from 'react';

/** A headline whose lines rise out of a mask, one after another. */
export default function Lines({ as: Tag = 'h2', lines }: { as?: 'h1' | 'h2'; lines: ReactNode[] }) {
  return (
    <Tag data-lines>
      {lines.map((l, i) => (
        <span className="line" key={i}>
          <span className="line-in">{l}</span>{' '}
        </span>
      ))}
    </Tag>
  );
}
