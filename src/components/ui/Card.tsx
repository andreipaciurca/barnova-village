import React from 'react';
import { cn } from '@/lib/utils';

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export function Card({ children, className = '' }: CardProps) {
  return (
    <div className={cn('bg-card text-card-foreground border border-border rounded-lg', className)}>
      {children}
    </div>
  );
}

export function CardHeader({ children, className = '' }: CardProps) {
  return <div className={cn('p-5 md:p-6', className)}>{children}</div>;
}

export function CardContent({ children, className = '' }: CardProps) {
  return <div className={cn('p-5 md:p-6 pt-0', className)}>{children}</div>;
}

export function CardFooter({ children, className = '' }: CardProps) {
  return <div className={cn('p-5 md:p-6 pt-0 flex items-center mt-auto', className)}>{children}</div>;
}
