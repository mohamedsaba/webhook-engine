/**
 * Parses a human-readable time window string into milliseconds.
 * Supports: "30s", "5m", "1h", "7d"
 */
export function parseWindow(window: string): number {
  const match = window.match(/^(\d+)(s|m|h|d)$/);
  if (!match) {
    throw new Error(`Invalid time window format: "${window}". Use e.g. "30s", "5m", "1h", "7d"`);
  }

  const value = parseInt(match[1], 10);
  const unit = match[2];

  const multipliers: Record<string, number> = {
    s: 1_000,
    m: 60_000,
    h: 3_600_000,
    d: 86_400_000,
  };

  return value * multipliers[unit];
}
