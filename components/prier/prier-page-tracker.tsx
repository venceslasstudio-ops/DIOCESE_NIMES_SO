'use client';

import { useEffect } from 'react';
import { trackEvent } from '@/lib/analytics/plausible';

export function PrierPageTracker({ date }: { date: string }) {
  useEffect(() => {
    // We send a custom event as specified
    trackEvent('Prier Page View', { date });
  }, [date]);

  return null;
}
