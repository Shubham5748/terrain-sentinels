import type { RiskLevel } from '../types';

export const riskColor: Record<RiskLevel, string> = {
  SAFE: '#22c55e',
  WATCH: '#f59e0b',
  HIGH: '#f97316',
  CRITICAL: '#ef4444',
};

export const riskTextClass: Record<RiskLevel, string> = {
  SAFE: 'text-status-safe',
  WATCH: 'text-status-watch',
  HIGH: 'text-status-high',
  CRITICAL: 'text-status-critical',
};

export const riskBgClass: Record<RiskLevel, string> = {
  SAFE: 'bg-status-safe/15',
  WATCH: 'bg-status-watch/15',
  HIGH: 'bg-status-high/15',
  CRITICAL: 'bg-status-critical/15',
};

export const riskBorderClass: Record<RiskLevel, string> = {
  SAFE: 'border-status-safe/40',
  WATCH: 'border-status-watch/40',
  HIGH: 'border-status-high/40',
  CRITICAL: 'border-status-critical/40',
};

export function riskLevelFromScore(score: number): RiskLevel {
  if (score >= 75) return 'CRITICAL';
  if (score >= 50) return 'HIGH';
  if (score >= 30) return 'WATCH';
  return 'SAFE';
}

export function formatEventType(type: string): string {
  return type.replace(/_/g, ' ');
}

export function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
}
