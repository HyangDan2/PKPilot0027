export function uid(prefix = 'id'): string {
  const raw =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;
  const compact = raw.replace(/[^A-Za-z0-9]/g, '').slice(0, 16);
  return `${prefix}_${compact}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}
