import React, { useState, useEffect } from 'react';
import { Activity, Cpu, Clock } from 'lucide-react';

export interface PerformanceMetrics {
  apiLatencyMs: number | null;
  memoryUsageMb: number | null;
}

interface PerformanceMonitorProps {
  metrics: PerformanceMetrics;
}

export const PerformanceMonitor: React.FC<PerformanceMonitorProps> = ({ metrics }) => {
  return (
    <div className="fixed bottom-4 right-4 z-50 p-3 rounded-xl bg-neutral-900/80 backdrop-blur-md border border-neutral-800 text-xs text-neutral-300 shadow-xl pointer-events-none">
      <div className="flex items-center gap-2 mb-2 font-semibold text-neutral-100">
        <Activity className="w-3.5 h-3.5 text-emerald-400" />
        <span>Performance</span>
      </div>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5"><Cpu className="w-3 h-3 text-sky-400" /> Memory</span>
          <span className="font-mono">{metrics.memoryUsageMb !== null ? `${metrics.memoryUsageMb} MB` : 'N/A'}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5"><Clock className="w-3 h-3 text-amber-400" /> Latency</span>
          <span className="font-mono">{metrics.apiLatencyMs !== null ? `${metrics.apiLatencyMs} ms` : 'N/A'}</span>
        </div>
      </div>
    </div>
  );
};
