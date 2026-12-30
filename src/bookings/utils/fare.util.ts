export const CURRENCY = 'INR';
export const GST_RATE = 0.05;                     // 5% — Indian domestic GST (MVP simplification)
export const FUEL_SURCHARGE_PER_PASSENGER = 500;  // ₹500 per passenger
export const BAGGAGE_RATE_PER_KG = 500;           // ₹500 per kg extra baggage

export interface FarePassengerInput {
  seatPrice: number;      // flight.basePrice × seat.priceMultiplier
  extraBaggageKg: number; // 0 if none
}

export interface FareBreakdown {
  baseFare: number;       // sum of seat prices
  taxes: number;          // gst + fuelSurcharge
  gst: number;
  fuelSurcharge: number;
  baggageFee: number;     // = ancillaryFare (only baggage is paid)
  ancillaryFare: number;
  totalFare: number;
  currency: string;
}

export function calculateFare(passengers: FarePassengerInput[]): FareBreakdown {
  if (passengers.length === 0) {
    throw new Error('Cannot calculate fare for zero passengers');
  }

  const baseFare = roundMoney(passengers.reduce((s, p) => s + p.seatPrice, 0));
  const gst = Math.round(baseFare * GST_RATE);
  const fuelSurcharge = FUEL_SURCHARGE_PER_PASSENGER * passengers.length;
  const taxes = gst + fuelSurcharge;

  const totalBaggageKg = passengers.reduce((s, p) => s + p.extraBaggageKg, 0);
  const baggageFee = calculateBaggageFee(totalBaggageKg);   // ← now rounded
  const ancillaryFare = baggageFee;
  const totalFare = calculateTotalFare(baseFare, taxes, ancillaryFare);  // ← now rounded

  return { baseFare, taxes, gst, fuelSurcharge, baggageFee, ancillaryFare, totalFare, currency: CURRENCY };
}

/** Round a money value to 2 decimals (paise). */
export function roundMoney(n: number): number {
  return Math.round(n * 100) / 100;
}

/** Compute the baggage fee from a total bag weight. */
export function calculateBaggageFee(totalBaggageKg: number): number {
  return roundMoney(totalBaggageKg * BAGGAGE_RATE_PER_KG);
}

/** Compute the total fare from its components. */
export function calculateTotalFare(
  baseFare: number,
  taxes: number,
  ancillaryFare: number,
): number {
  return roundMoney(baseFare + taxes + ancillaryFare);
}