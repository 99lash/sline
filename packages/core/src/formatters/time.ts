/**
 * Formats ISO reset timestamp into countdown duration (e.g. "2h 15m", "49m", "now").
 */
export function formatResetTime(resetTimeStr: string, now: number = Date.now()): string {
  try {
    const reset = new Date(resetTimeStr);
    if (isNaN(reset.getTime())) return '';
    const diffSeconds = Math.floor((reset.getTime() - now) / 1000);
    if (diffSeconds <= 0) return 'now';
    const minutes = Math.floor((diffSeconds + 59) / 60);
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours >= 24) {
      const days = Math.floor(hours / 24);
      const remHours = hours % 24;
      return remHours ? `${days}d ${remHours}h` : `${days}d`;
    }
    return mins ? `${hours}h ${mins}m` : `${hours}h`;
  } catch {
    return '';
  }
}
