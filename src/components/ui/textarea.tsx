import { forwardRef } from 'react';
import { cn } from '../../lib/utils';

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  className?: string;
}

const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className = '', ...props }, ref) => {
    const baseClasses = 'w-full bg-transparent border border-gray-200 rounded-md text-[var(--text-secondary)] focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent px-2 py-1 text-xs';
    
    return (
      <textarea
        ref={ref}
        className={cn(baseClasses, className)}
        {...props}
      />
    );
  }
);

Textarea.displayName = 'Textarea';

export default Textarea; 