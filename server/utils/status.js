// Availability and overdue status are worked out here on every read. They are
// never stored, so they cannot disagree with the checkout records.

export function overdueFilter(now = new Date()) {
  return { status: 'active', dueDate: { $lt: now } };
}

export function getCheckoutStatus(checkout, now = new Date()) {
  if (checkout.status === 'returned') return 'returned';
  return checkout.dueDate < now ? 'overdue' : 'active';
}

export function getDeviceStatus(device, activeCheckout) {
  if (activeCheckout) return 'checked_out';
  return device.underMaintenance ? 'maintenance' : 'available';
}

// Shapes a checkout for the API. Expects deviceId to be populated.
export function formatCheckout(checkout) {
  const { deviceId, ...fields } = checkout;
  return { ...fields, device: deviceId, displayStatus: getCheckoutStatus(checkout) };
}

export function formatDevice(device, activeCheckout) {
  return {
    ...device,
    status: getDeviceStatus(device, activeCheckout),
    activeCheckout: activeCheckout
      ? { ...activeCheckout, displayStatus: getCheckoutStatus(activeCheckout) }
      : null,
  };
}
