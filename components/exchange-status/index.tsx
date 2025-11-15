'use client';

import { motion } from 'framer-motion';
import { CheckCircle, XCircle, AlertCircle, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { ExchangeStatus as ExchangeStatusType } from '@/lib/types';
import { cn } from '@/lib/utils/cn';

interface ExchangeStatusProps {
  statuses: Map<string, ExchangeStatusType>;
}

export function ExchangeStatus({ statuses }: ExchangeStatusProps) {
  const getStatusIcon = (status: ExchangeStatusType['status']) => {
    switch (status) {
      case 'connected':
        return <CheckCircle className="h-4 w-4 text-profit" />;
      case 'connecting':
        return <Loader2 className="h-4 w-4 text-binance animate-spin" />;
      case 'disconnected':
        return <AlertCircle className="h-4 w-4 text-gray-400" />;
      case 'error':
        return <XCircle className="h-4 w-4 text-loss" />;
    }
  };

  const getStatusVariant = (status: ExchangeStatusType['status']) => {
    switch (status) {
      case 'connected':
        return 'success';
      case 'connecting':
        return 'default';
      case 'disconnected':
        return 'outline';
      case 'error':
        return 'error';
    }
  };

  return (
    <div className="bg-gradient-to-br from-gray-900/90 to-gray-800/90 backdrop-blur-sm border border-gray-700/50 rounded-lg p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-300 flex items-center gap-2">
          <Activity className="h-4 w-4" />
          Exchange Status
        </h3>
        <div className="flex gap-2">
          {Array.from(statuses.entries()).map(([name, status]) => (
            <motion.div
              key={name}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.2 }}
            >
              <Badge
                variant={getStatusVariant(status.status)}
                className={cn(
                  'flex items-center gap-1.5 uppercase',
                  status.status === 'connected' && 'animate-pulse-glow'
                )}
              >
                {getStatusIcon(status.status)}
                {name}
              </Badge>
            </motion.div>
          ))}
        </div>
      </div>
      {Array.from(statuses.values()).some(s => s.error) && (
        <div className="mt-2 text-xs text-loss">
          {Array.from(statuses.entries())
            .filter(([_, s]) => s.error)
            .map(([name, s]) => (
              <div key={name}>{name}: {s.error}</div>
            ))}
        </div>
      )}
    </div>
  );
}

function Activity({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
    </svg>
  );
}
