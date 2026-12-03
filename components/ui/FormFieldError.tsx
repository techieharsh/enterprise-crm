'use client';

import React from 'react';
import { AlertCircle } from 'lucide-react';

interface FormFieldErrorProps {
  message?: string;
}

export function FormFieldError({ message }: FormFieldErrorProps) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-red-600">
      <AlertCircle className="w-3 h-3 shrink-0" />
      <span>{message}</span>
    </p>
  );
}

interface RequiredMarkProps {
  show?: boolean;
}

export function RequiredMark({ show = true }: RequiredMarkProps) {
  if (!show) return null;
  return (
    <span className="text-red-500 ml-0.5" aria-hidden="true">
      *
    </span>
  );
}
