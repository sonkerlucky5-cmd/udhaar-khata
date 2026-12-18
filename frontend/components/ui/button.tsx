import * as React from 'react';
type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'default' | 'secondary' | 'outline' | 'ghost' | 'destructive'; size?: 'default' | 'sm' | 'lg' };
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button({ className = '', variant = 'default', size = 'default', ...props }, ref) {
  return <button ref={ref} className={'ui-button ui-button-' + variant + ' ui-size-' + size + ' ' + className} {...props} />;
});
