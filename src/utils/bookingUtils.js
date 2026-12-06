export const BOOKING_GST_RATE = 0.18;
export const CANCELLATION_FEE_RATE = 0.15;

export function getBookingTotal(booking) {
  if (!booking) return 0;
  return Number(booking.totalCost) || Number(booking.amountPaid) || Number(booking.price) || 0;
}

export function calculateGstBreakdown(totalAmount) {
  const gross = Math.max(0, Number(totalAmount) || 0);
  const baseFare = Math.round(gross / (1 + BOOKING_GST_RATE));
  const gstAmount = gross - baseFare;
  return { gross, baseFare, gstAmount };
}

export function calculateCancellationRefund(totalAmount) {
  const grossFare = Math.max(0, Number(totalAmount) || 0);
  const cancellationCharge = Math.round(grossFare * CANCELLATION_FEE_RATE);
  const netRefund = Math.max(0, grossFare - cancellationCharge);
  return { grossFare, cancellationCharge, netRefund };
}
