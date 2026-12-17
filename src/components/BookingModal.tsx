import { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { signInWithPopup } from 'firebase/auth';
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import {
  CheckCircle2,
  CreditCard,
  Lock,
  Printer,
  ShieldCheck,
  Smartphone,
  Building2,
  X,
} from 'lucide-react';
import {
  BREAKFAST_PLANS,
  SUITES,
  type BookingRecord,
  type BreakfastPlanId,
  type PaymentMethodId,
  type RoomHoldRecord,
  type SuiteOption,
  addDaysIso,
  calculateNights,
  formatUgx,
  formatUsd,
  getRemainingUnits,
  getTodayIso,
} from '../data/hotelData';
import { OperationType, auth, db, googleProvider, handleFirestoreError } from '../firebase';

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  initialSuite: SuiteOption;
  initialBreakfastPlan: BreakfastPlanId;
  initialCheckIn: string;
  initialCheckOut: string;
  initialGuests: number;
  roomHolds: RoomHoldRecord[];
  onBookingConfirmed: (booking: BookingRecord) => void;
}

export function BookingModal({
  isOpen,
  onClose,
  user,
  initialSuite,
  initialBreakfastPlan,
  initialCheckIn,
  initialCheckOut,
  initialGuests,
  roomHolds,
  onBookingConfirmed,
}: BookingModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [suiteId, setSuiteId] = useState(initialSuite.id);
  const [checkIn, setCheckIn] = useState(initialCheckIn);
  const [checkOut, setCheckOut] = useState(initialCheckOut);
  const [unitsBooked, setUnitsBooked] = useState(1);
  const [guestsCount, setGuestsCount] = useState(initialGuests);
  const [breakfastPlan, setBreakfastPlan] = useState<BreakfastPlanId>(initialBreakfastPlan);
  const [specialRequests, setSpecialRequests] = useState('');

  const [guestName, setGuestName] = useState(user?.displayName || '');
  const [guestEmail, setGuestEmail] = useState(user?.email || '');
  const [guestPhone, setGuestPhone] = useState('+256 772 ');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>('card');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [momoPhone, setMomoPhone] = useState('+256 77');

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingRecord | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setSuiteId(initialSuite.id);
      setCheckIn(initialCheckIn);
      setCheckOut(initialCheckOut);
      setGuestsCount(initialGuests);
      setBreakfastPlan(initialBreakfastPlan);
      setUnitsBooked(1);
      setErrorMsg(null);
      setConfirmedBooking(null);
      if (user) {
        setGuestName((prev) => prev || user.displayName || '');
        setGuestEmail((prev) => prev || user.email || '');
      }
    }
  }, [isOpen, initialSuite.id, initialCheckIn, initialCheckOut, initialGuests, initialBreakfastPlan, user]);

  const selectedSuite = useMemo(
    () => SUITES.find((s) => s.id === suiteId) || SUITES[0],
    [suiteId]
  );

  const selectedBreakfast = useMemo(
    () => BREAKFAST_PLANS.find((b) => b.id === breakfastPlan) || BREAKFAST_PLANS[0],
    [breakfastPlan]
  );

  const nights = calculateNights(checkIn, checkOut);
  const remainingUnits = getRemainingUnits(selectedSuite, roomHolds, checkIn, checkOut);

  const roomSubtotal = selectedSuite.priceUsd * Math.max(1, nights) * unitsBooked;
  const breakfastTotal = selectedBreakfast.priceAddonUsd * unitsBooked;
  const taxesAndLevy = Math.round((roomSubtotal + breakfastTotal) * 0.18);
  const grandTotalUsd = roomSubtotal + breakfastTotal + taxesAndLevy;

  if (!isOpen) return null;

  const todayIso = getTodayIso();

  function handleNextStep() {
    setErrorMsg(null);
    if (!checkIn || !checkOut || nights < 1) {
      setErrorMsg('Please choose valid check-in and check-out dates (minimum 1 night).');
      return;
    }
    if (checkIn < todayIso) {
      setErrorMsg('Check-in date cannot be in the past.');
      return;
    }
    if (remainingUnits < unitsBooked) {
      setErrorMsg(
        `Only ${remainingUnits} ${selectedSuite.name} unit(s) available for those dates.`
      );
      return;
    }
    setStep(2);
  }

  function validatePaymentFields(): string | null {
    const cleanName = guestName.trim();
    const cleanEmail = guestEmail.trim();
    const cleanPhone = guestPhone.trim();

    if (cleanName.length < 2) return 'Please enter the primary guest full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return 'Please enter a valid email address for your confirmation pass.';
    }
    if (cleanPhone.length < 6) {
      return 'Please provide a valid contact phone number.';
    }

    if (paymentMethod === 'card') {
      const digits = cardNumber.replace(/\s+/g, '');
      if (!/^\d{13,19}$/.test(digits)) {
        return 'Enter a valid 13–19 digit card number.';
      }
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardExpiry.trim())) {
        return 'Enter card expiry in MM/YY format.';
      }
      if (!/^\d{3,4}$/.test(cardCvv.trim())) {
        return 'Enter a valid 3 or 4 digit security code.';
      }
    } else if (paymentMethod === 'mtn-momo' || paymentMethod === 'airtel-money') {
      const digits = momoPhone.replace(/[\s\-+]/g, '');
      if (digits.length < 9) {
        return 'Enter a valid Uganda Mobile Money phone number.';
      }
    }
    return null;
  }

  async function handleConfirmAndPay() {
    setErrorMsg(null);
    const validationError = validatePaymentFields();
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    setSubmitting(true);
    try {
      let activeUser = auth.currentUser;
      if (!activeUser) {
        const cred = await signInWithPopup(auth, googleProvider);
        activeUser = cred.user;
      }

      if (!activeUser || !activeUser.emailVerified) {
        setErrorMsg('A verified Google account is required to confirm your reservation.');
        setSubmitting(false);
        return;
      }

      const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
      const bookingId = `BH-${Date.now()}-${suffix}`;
      const confirmationCode = `BH-${new Date().getFullYear()}-${suffix}`;

      const paymentReference =
        paymentMethod === 'card'
          ? `GW-CARD-${cardNumber.replace(/\s+/g, '').slice(-4) || '0000'}-${suffix}`
          : paymentMethod === 'mtn-momo'
            ? `MOMO-${suffix}`
            : paymentMethod === 'airtel-money'
              ? `AIRTEL-${suffix}`
              : `ARRIVAL-${suffix}`;

      const paymentStatus: BookingRecord['paymentStatus'] =
        paymentMethod === 'pay-on-arrival' ? 'pending_arrival' : 'paid';

      const bookingPayload = {
        userId: activeUser.uid,
        confirmationCode,
        roomId: selectedSuite.id,
        roomName: selectedSuite.name,
        guestName: guestName.trim().slice(0, 100),
        guestEmail: guestEmail.trim().slice(0, 160),
        guestPhone: guestPhone.trim().slice(0, 30),
        checkIn,
        checkOut,
        nights,
        guestsCount,
        unitsBooked,
        breakfastPlan,
        specialRequests: specialRequests.trim().slice(0, 500),
        paymentMethod,
        paymentStatus,
        paymentReference,
        totalUsd: grandTotalUsd,
        status: 'confirmed' as const,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const holdPayload = {
        bookingId,
        roomId: selectedSuite.id,
        checkIn,
        checkOut,
        unitsBooked,
        status: 'confirmed' as const,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const batch = writeBatch(db);
      batch.set(doc(db, 'bookings', bookingId), bookingPayload);
      batch.set(doc(db, 'room_holds', bookingId), holdPayload);

      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `bookings/${bookingId}`);
      }

      const confirmedRecord: BookingRecord = {
        ...bookingPayload,
        id: bookingId,
      };
      setConfirmedBooking(confirmedRecord);
      onBookingConfirmed(confirmedRecord);
      setStep(3);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to complete booking. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="relative w-full max-w-3xl bg-[#11151B]/80 backdrop-blur-2xl border border-white/20 rounded-xl overflow-hidden my-8 shadow-[0_24px_64px_rgba(0,0,0,0.65)]">
        {/* Header */}
        <div className="px-6 py-5 bg-[#090B0E]/60 border-b border-white/15 flex items-center justify-between gap-4">
          <div>
            <h2
              id="booking-modal-title"
              className="text-xl font-semibold tracking-tight text-white"
            >
              {step === 1 && 'Configure Your Stay'}
              {step === 2 && 'Guest Details & Secure Checkout'}
              {step === 3 && 'Reservation Confirmed'}
            </h2>
            <p className="text-xs text-[#94A0B2] mt-0.5">
              Burambira Heights · Step {step} of 3
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-white/10 text-[#B8C0CC] hover:text-white hover:bg-white/5 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step 1: Stay & Suite Selection */}
        {step === 1 && (
          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#B8C0CC] mb-1.5">
                  Suite Selection
                </label>
                <select
                  value={suiteId}
                  onChange={(e) => setSuiteId(e.target.value as SuiteOption['id'])}
                  className="w-full bg-[#090B0E] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#D99B3B]"
                >
                  {SUITES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} — {formatUgx(s.priceUsd)} ({formatUsd(s.priceUsd)}) / night
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#B8C0CC] mb-1.5">
                  Check-in Date
                </label>
                <input
                  type="date"
                  min={todayIso}
                  value={checkIn}
                  onChange={(e) => {
                    const nextIn = e.target.value;
                    setCheckIn(nextIn);
                    if (nextIn >= checkOut) {
                      setCheckOut(addDaysIso(nextIn, 1));
                    }
                  }}
                  className="w-full bg-[#090B0E] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white font-mono focus:outline-none focus:border-[#D99B3B]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#B8C0CC] mb-1.5">
                  Check-out Date
                </label>
                <input
                  type="date"
                  min={addDaysIso(checkIn || todayIso, 1)}
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="w-full bg-[#090B0E] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white font-mono focus:outline-none focus:border-[#D99B3B]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#B8C0CC] mb-1.5">
                  Number of Suites (Open: {remainingUnits})
                </label>
                <select
                  value={unitsBooked}
                  onChange={(e) => setUnitsBooked(Number(e.target.value))}
                  className="w-full bg-[#090B0E] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white font-mono focus:outline-none focus:border-[#D99B3B]"
                >
                  {[1, 2, 3, 4].map((n) => (
                    <option key={n} value={n} disabled={n > Math.max(1, remainingUnits)}>
                      {n} {n === 1 ? 'Suite' : 'Suites'}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#B8C0CC] mb-1.5">
                  Guests
                </label>
                <select
                  value={guestsCount}
                  onChange={(e) => setGuestsCount(Number(e.target.value))}
                  className="w-full bg-[#090B0E] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white font-mono focus:outline-none focus:border-[#D99B3B]"
                >
                  {[1, 2, 3, 4, 5, 6].map((g) => (
                    <option key={g} value={g}>
                      {g} {g === 1 ? 'Guest' : 'Guests'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#B8C0CC] mb-2">
                Breakfast Offering
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {BREAKFAST_PLANS.map((plan) => {
                  const active = breakfastPlan === plan.id;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setBreakfastPlan(plan.id)}
                      className={`text-left p-3.5 rounded-lg border transition-colors ${
                        active
                          ? 'border-[#D99B3B] bg-[#D99B3B]/10'
                          : 'border-white/10 bg-[#090B0E] hover:border-white/25'
                      }`}
                    >
                      <div className="text-xs font-semibold text-white">{plan.title}</div>
                      <div className="text-xs font-mono text-[#D99B3B] mt-1 tabular-nums">
                        {plan.priceAddonUsd === 0
                          ? 'Included'
                          : `+${formatUgx(plan.priceAddonUsd)} (${formatUsd(plan.priceAddonUsd)})`}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#B8C0CC] mb-1.5">
                Arrival Notes or Dietary Requests (Optional)
              </label>
              <textarea
                rows={2}
                maxLength={500}
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                placeholder="e.g., Late evening arrival from Kabale, Bwindi transfer request, vegetarian breakfast..."
                className="w-full bg-[#090B0E] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder:text-[#6B7688] focus:outline-none focus:border-[#D99B3B]"
              />
            </div>

            {/* Pricing Breakdown */}
            <div className="bg-[#090B0E]/65 backdrop-blur-md border border-white/15 rounded-lg p-4 space-y-2 text-xs">
              <div className="flex justify-between gap-3 text-[#B8C0CC]">
                <span>
                  {selectedSuite.name} × {Math.max(1, nights)} night(s) × {unitsBooked} unit(s)
                </span>
                <span className="font-mono tabular-nums text-white text-right">
                  {formatUgx(roomSubtotal)}{' '}
                  <span className="text-[#94A0B2]">({formatUsd(roomSubtotal)})</span>
                </span>
              </div>
              <div className="flex justify-between gap-3 text-[#B8C0CC]">
                <span>Breakfast ({selectedBreakfast.title})</span>
                <span className="font-mono tabular-nums text-white text-right">
                  {breakfastTotal === 0 ? (
                    'Included'
                  ) : (
                    <>
                      {formatUgx(breakfastTotal)}{' '}
                      <span className="text-[#94A0B2]">({formatUsd(breakfastTotal)})</span>
                    </>
                  )}
                </span>
              </div>
              <div className="flex justify-between gap-3 text-[#B8C0CC]">
                <span>Uganda VAT & Highland Tourism Levy (18%)</span>
                <span className="font-mono tabular-nums text-white text-right">
                  {formatUgx(taxesAndLevy)}{' '}
                  <span className="text-[#94A0B2]">({formatUsd(taxesAndLevy)})</span>
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-white/15 text-sm font-semibold text-white">
                <span>Total Stay Amount</span>
                <div className="text-right">
                  <span className="font-mono tabular-nums text-[#D99B3B]">
                    {formatUgx(grandTotalUsd)}
                  </span>
                  <span className="block text-[11px] font-mono font-normal text-[#B8C0CC] tabular-nums">
                    ≈ {formatUsd(grandTotalUsd)} USD
                  </span>
                </div>
              </div>
            </div>

            {errorMsg && (
              <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-3.5 py-2.5">
                {errorMsg}
              </p>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-sm font-medium text-[#B8C0CC] hover:text-white rounded-lg border border-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleNextStep}
                className="px-5 py-2.5 text-sm font-semibold bg-[#D99B3B] text-[#090B0E] rounded-lg hover:bg-[#E8AD4E] transition-colors whitespace-nowrap shrink-0"
              >
                Continue to Payment
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Guest Details & Payment Gateway */}
        {step === 2 && (
          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#B8C0CC] mb-1.5">
                  Primary Guest Name
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Full legal name"
                  className="w-full bg-[#090B0E] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#D99B3B]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#B8C0CC] mb-1.5">
                  Confirmation Email
                </label>
                <input
                  type="email"
                  maxLength={160}
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-[#090B0E] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#D99B3B]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#B8C0CC] mb-1.5">
                  Phone / WhatsApp
                </label>
                <input
                  type="tel"
                  maxLength={30}
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  placeholder="+256 772 000 000"
                  className="w-full bg-[#090B0E] border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white font-mono focus:outline-none focus:border-[#D99B3B]"
                />
              </div>
            </div>

            {/* Payment Gateway Selector */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#B8C0CC]">
                  Payment Gateway Method
                </span>
                <span className="text-xs text-[#94A0B2] inline-flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5 text-[#D99B3B]" />
                  Tokenized Gateway Checkout
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                  { id: 'card' as const, label: 'Card (Visa/MC)', icon: CreditCard },
                  { id: 'mtn-momo' as const, label: 'MTN MoMo', icon: Smartphone },
                  { id: 'airtel-money' as const, label: 'Airtel Money', icon: Smartphone },
                  { id: 'pay-on-arrival' as const, label: 'Pay at Hotel', icon: Building2 },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = paymentMethod === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPaymentMethod(opt.id)}
                      className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'border-[#D99B3B] bg-[#D99B3B]/15 text-white'
                          : 'border-white/10 bg-[#090B0E] text-[#B8C0CC] hover:border-white/25'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 text-[#D99B3B] shrink-0" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              {paymentMethod === 'card' && (
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-4 bg-[#090B0E] border border-white/10 rounded-lg">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] text-[#94A0B2] mb-1">
                      Card Number
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={23}
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      placeholder="4242 4242 4242 4242"
                      className="w-full bg-[#11151B] border border-white/15 rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-[#D99B3B]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#94A0B2] mb-1">
                      Expiry (MM/YY)
                    </label>
                    <input
                      type="text"
                      maxLength={5}
                      value={cardExpiry}
                      onChange={(e) => setCardExpiry(e.target.value)}
                      placeholder="08/29"
                      className="w-full bg-[#11151B] border border-white/15 rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-[#D99B3B]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#94A0B2] mb-1">
                      Security Code
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      value={cardCvv}
                      onChange={(e) => setCardCvv(e.target.value)}
                      placeholder="123"
                      className="w-full bg-[#11151B] border border-white/15 rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-[#D99B3B]"
                    />
                  </div>
                </div>
              )}

              {(paymentMethod === 'mtn-momo' || paymentMethod === 'airtel-money') && (
                <div className="p-4 bg-[#090B0E] border border-white/10 rounded-lg space-y-2">
                  <label className="block text-xs text-[#B8C0CC]">
                    {paymentMethod === 'mtn-momo' ? 'MTN Mobile Money' : 'Airtel Money'} Number (Uganda)
                  </label>
                  <input
                    type="tel"
                    maxLength={20}
                    value={momoPhone}
                    onChange={(e) => setMomoPhone(e.target.value)}
                    placeholder="+256 772 000 000"
                    className="w-full bg-[#11151B] border border-white/15 rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-[#D99B3B]"
                  />
                  <p className="text-[11px] text-[#94A0B2]">
                    Instant mobile money authorization prompt for {formatUgx(grandTotalUsd)} ({formatUsd(grandTotalUsd)}).
                  </p>
                </div>
              )}

              {paymentMethod === 'pay-on-arrival' && (
                <div className="p-4 bg-[#090B0E] border border-white/10 rounded-lg text-xs text-[#B8C0CC]">
                  Your suite hold is locked immediately. Settle {formatUsd(grandTotalUsd)} ({formatUgx(grandTotalUsd)}) via card, mobile money, or cash upon arrival at Burambira Heights reception.
                </div>
              )}
            </div>

            {!user && (
              <div className="p-3.5 rounded-lg bg-[#D99B3B]/10 border border-[#D99B3B]/30 text-xs text-[#F2F4F7] flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-[#D99B3B] shrink-0 mt-0.5" />
                <span>
                  Clicking confirm will open Google Sign-In so your reservation receipt and suite hold are securely tied to your guest account.
                </span>
              </div>
            )}

            {errorMsg && (
              <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-3.5 py-2.5">
                {errorMsg}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-4 py-2.5 text-sm font-medium text-[#B8C0CC] hover:text-white rounded-lg border border-white/10"
              >
                Back to Stay Details
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmAndPay}
                className="px-5 py-2.5 text-sm font-semibold bg-[#D99B3B] text-[#090B0E] rounded-lg hover:bg-[#E8AD4E] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
              >
                {submitting
                  ? 'Confirming Reservation...'
                  : user
                    ? `Confirm & Pay ${formatUgx(grandTotalUsd)}`
                    : `Sign in & Pay ${formatUgx(grandTotalUsd)}`}
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Instant Confirmation Pass */}
        {step === 3 && confirmedBooking && (
          <div className="p-6 space-y-6">
            <div className="flex items-start gap-4 p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/30">
              <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-white">
                  Instant Confirmation Issued
                </h3>
                <p className="text-xs text-[#D3DAE3]">
                  Your suite at Burambira Heights is reserved and locked in our live Kabale availability register.
                </p>
              </div>
            </div>

            <div className="bg-[#090B0E] border border-white/10 rounded-xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10">
                <div>
                  <span className="text-xs text-[#94A0B2]">Confirmation Code</span>
                  <div className="font-mono text-2xl font-semibold text-[#D99B3B] tabular-nums">
                    {confirmedBooking.confirmationCode}
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs text-[#94A0B2]">Payment Reference</span>
                  <div className="font-mono text-sm text-white tabular-nums">
                    {confirmedBooking.paymentReference}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <span className="text-[#94A0B2] block">Suite</span>
                  <span className="text-white font-medium">{confirmedBooking.roomName}</span>
                </div>
                <div>
                  <span className="text-[#94A0B2] block">Check-in</span>
                  <span className="text-white font-mono tabular-nums">{confirmedBooking.checkIn}</span>
                </div>
                <div>
                  <span className="text-[#94A0B2] block">Check-out</span>
                  <span className="text-white font-mono tabular-nums">{confirmedBooking.checkOut}</span>
                </div>
                <div>
                  <span className="text-[#94A0B2] block">Total Settled</span>
                  <span className="text-[#D99B3B] font-mono font-semibold tabular-nums block">
                    {formatUgx(confirmedBooking.totalUsd)}
                  </span>
                  <span className="text-[#B8C0CC] font-mono text-[11px] tabular-nums">
                    ≈ {formatUsd(confirmedBooking.totalUsd)} USD
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-white/10 text-xs text-[#B8C0CC] flex flex-wrap justify-between gap-2">
                <span>Guest: {confirmedBooking.guestName} ({confirmedBooking.guestEmail})</span>
                <span>Check-in 14:00 EAT · Burambira, Kabale District</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-medium text-[#D3DAE3] border border-white/15 rounded-lg hover:bg-white/5 transition-colors"
              >
                <Printer className="w-4 h-4" />
                <span>Print Confirmation Pass</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 text-sm font-semibold bg-[#D99B3B] text-[#090B0E] rounded-lg hover:bg-[#E8AD4E] transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
