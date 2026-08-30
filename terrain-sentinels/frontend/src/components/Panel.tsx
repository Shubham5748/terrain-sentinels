import type { ReactNode } from 'react';
import clsx from 'clsx';

export function Panel({
  title,
  children,
  className,
  right,
}: {
  title?: string;
  children: ReactNode;
  className?: string;
  right?: ReactNode;
}) {
  return (
    <div className={clsx('command-panel rounded-md flex flex-col overflow-hidden', className)}>
      {title && (
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-base-700">
          <span className="command-panel-header">{title}</span>
          {right}
        </div>
      )}
      <div className="flex-1 min-h-0">{children}</div>
    </div>
  );
}
