export function isSnoozedAlert(alert, now = Date.now()) {
  return Boolean(alert.snoozedUntil && Date.parse(alert.snoozedUntil) > now);
}

export function isOverdueAlert(alert, now = Date.now()) {
  return !alert.dismissed && !alert.acknowledged && !isSnoozedAlert(alert, now) && Date.parse(alert.dueDate) < now;
}

export function isUrgentAlert(alert, now = Date.now()) {
  if (alert.dismissed || alert.acknowledged || isSnoozedAlert(alert, now)) return false;
  return alert.severity === 'critical' || isOverdueAlert(alert, now);
}

export function isUpcomingAlert(alert, now = Date.now()) {
  return !alert.dismissed && !alert.acknowledged && !isSnoozedAlert(alert, now) && Date.parse(alert.dueDate) >= now;
}
