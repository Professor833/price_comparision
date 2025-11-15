'use client';

import { useState, useEffect } from 'react';
import type { ExchangeStatus } from '@/lib/types';

export function useExchangeStatus() {
  const [statuses, setStatuses] = useState<Map<string, ExchangeStatus>>(new Map());
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchStatuses = async () => {
      try {
        const response = await fetch('/api/ws', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ action: 'status' }),
        });

        const data = await response.json();

        if (data.success && data.data) {
          const statusMap = new Map<string, ExchangeStatus>();
          data.data.forEach((status: ExchangeStatus) => {
            statusMap.set(status.exchange, status);
          });
          setStatuses(statusMap);
        }

        setIsLoading(false);
      } catch (error) {
        console.error('[useExchangeStatus] Error fetching statuses:', error);
        setIsLoading(false);
      }
    };

    fetchStatuses();

    // Poll for status updates every 5 seconds
    const intervalId = setInterval(fetchStatuses, 5000);

    return () => {
      clearInterval(intervalId);
    };
  }, []);

  return { statuses, isLoading };
}
