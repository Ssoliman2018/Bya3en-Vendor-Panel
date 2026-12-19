'use client';

import { useEffect, useState } from 'react';

import { fetchLaunchOffer, type LaunchOffer } from '@/features/onboarding/api';

/** Launch offer (first N merchants free for M months). null while loading or if the check failed: then we just charge. */
export function useLaunchOffer(): LaunchOffer | null {
  const [offer, setOffer] = useState<LaunchOffer | null>(null);
  useEffect(() => {
    let live = true;
    fetchLaunchOffer()
      .then((o) => live && setOffer(o))
      .catch(() => live && setOffer(null));
    return () => {
      live = false;
    };
  }, []);
  return offer;
}
