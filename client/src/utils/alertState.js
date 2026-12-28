export function isOverdueAlert(alert, now = Date.now()) {
  return !alert.dismissed && !alert.acknowledged && Date.parse(alert.dueDate) < now;
}

export function isUrgentAlert(alert, now = Date.now()) {
  if (alert.dismissed || alert.acknowledged) return false;
  return alert.severity === 'critical' || isOverdueAlert(alert, now);
}

export function isUpcomingAlert(alert, now = Date.now()) {
  return !alert.dismissed && !alert.acknowledged && !alert.fired && Date.parse(alert.dueDate) >= now;
}
