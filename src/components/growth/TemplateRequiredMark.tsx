import React from 'react';

export function TemplateRequiredMark() {
  return <span aria-hidden="true" className="ml-0.5 text-red-600 after:content-['*']" />;
}
