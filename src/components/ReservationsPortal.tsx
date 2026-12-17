import { useState } from 'react';
import type { User } from 'firebase/auth';
import { signInWithPopup, signOut } from 'firebase/auth';
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { Calendar, LogOut, ShieldCheck } from 'lucide-react';
import { type BookingRecord, formatUgx, formatUsd } from '../data/hotelData';
import { OperationType, auth, db, googleProvider, handleFirestoreError } from '../firebase';

interface ReservationsPortalProps {
  user: User | null;
  authReady: boolean;
  bookings: BookingRecord[];
  loading: boolean;
  onOpenNewBooking: () => void;
}

export function ReservationsPortal({
  user,
  authReady,
  bookings,
  loading,
  onOpenNewBooking,
}: ReservationsPortalProps) {
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function handleSignIn() {
    setActionError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Sign-in cancelled.');
    }
  }

  async function handleCancelReservation(bookingId: string) {
    if (!user) return;
    setActionError(null);
    setCancellingId(bookingId);
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'bookings', bookingId), {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'room_holds', bookingId), {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `bookings/${bookingId}`);
      }
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to cancel reservation.'
      );
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <section id="reservations" className="py-20 sm:py-24 border-t border-white/15 bg-[#090B0E]/50 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-10">
          <div className="space-y-2.5 max-w-2xl">
            <p className="text-xs font-medium tracking-wider text-[#D99B3B]">
              04. Guest Reservations Portal
            </p>
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-white">
              Manage Your Confirmed Stays
            </h2>
            <p className="text-sm sm:text-base text-[#C2C9D4]">
              View active booking passes, payment references, or release dates in real time.
            </p>
          </div>

          {user && (
            <div className="flex items-center gap-3 self-start sm:self-auto">
              <span className="text-xs text-[#C2C9D4] truncate max-w-[200px]">
                {user.email}
              </span>
              <button
                type="button"
                onClick={() => void signOut(auth)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#D3DAE3] bg-[#11151B]/60 backdrop-blur-md border border-white/15 rounded-lg hover:bg-white/10 whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>

        {actionError && (
          <p className="mb-6 text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3">
            {actionError}
          </p>
        )}

        {!authReady ? (
          <div className="p-8 border border-white/15 rounded-xl bg-[#11151B]/60 backdrop-blur-xl text-sm text-[#B8C0CC]">
            Verifying reservation session...
          </div>
        ) : !user ? (
          <div className="p-8 sm:p-10 border border-white/15 rounded-xl bg-[#11151B]/60 backdrop-blur-xl flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-[0_12px_36px_rgba(0,0,0,0.35)]">
            <div className="space-y-2 max-w-xl">
              <div className="inline-flex items-center gap-2 text-xs font-medium text-[#D99B3B]">
                <ShieldCheck className="w-4 h-4" />
                <span>Private Guest Access</span>
              </div>
              <h3 className="text-xl font-semibold text-white">
                Sign in to view your Burambira Heights bookings
              </h3>
              <p className="text-sm text-[#B8C0CC]">
                Reservation details, guest contact records, and payment receipts are encrypted and accessible only to the verified booking owner.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <button
                type="button"
                onClick={handleSignIn}
                className="px-5 py-2.5 text-sm font-semibold bg-[#D99B3B] text-[#090B0E] rounded-lg hover:bg-[#E8AD4E] transition-colors whitespace-nowrap shrink-0"
              >
                Sign in with Google
              </button>
              <button
                type="button"
                onClick={onOpenNewBooking}
                className="px-5 py-2.5 text-sm font-medium text-white bg-white/5 border border-white/15 rounded-lg hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
              >
                New Reservation
              </button>
            </div>
          </div>
        ) : loading ? (
          <div className="p-8 border border-white/15 rounded-xl bg-[#11151B]/60 backdrop-blur-xl text-sm text-[#B8C0CC]">
            Loading your reservations...
          </div>
        ) : bookings.length === 0 ? (
          <div className="p-8 sm:p-10 border border-white/15 rounded-xl bg-[#11151B]/60 backdrop-blur-xl flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-[0_12px_36px_rgba(0,0,0,0.35)]">
            <div className="space-y-1.5">
              <h3 className="text-lg font-semibold text-white">
                No reservations recorded yet
              </h3>
              <p className="text-sm text-[#B8C0CC]">
                Select any highland suite above to check dates and generate an instant confirmation pass.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenNewBooking}
              className="px-5 py-2.5 text-sm font-semibold bg-[#D99B3B] text-[#090B0E] rounded-lg hover:bg-[#E8AD4E] transition-colors whitespace-nowrap shrink-0"
            >
              Reserve a Suite
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {bookings.map((b) => {
              const isConfirmed = b.status === 'confirmed';
              return (
                <div
                  key={b.id}
                  className="bg-[#11151B]/60 backdrop-blur-xl border border-white/15 rounded-xl p-6 space-y-4 flex flex-col justify-between shadow-[0_12px_32px_rgba(0,0,0,0.3)]"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <span className="font-mono text-xs text-[#D99B3B] tabular-nums">
                          {b.confirmationCode}
                        </span>
                        <h3 className="text-lg font-semibold text-white mt-0.5">
                          {b.roomName}
                        </h3>
                      </div>
                      <span
                        className={`text-xs font-medium px-2.5 py-1 rounded ${
                          isConfirmed
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-white/10 text-[#94A0B2]'
                        }`}
                      >
                        {isConfirmed ? 'Confirmed' : 'Cancelled'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#B8C0CC] font-mono tabular-nums pt-2 border-t border-white/10">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#D99B3B]" />
                        {b.checkIn} → {b.checkOut}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{b.nights} night(s)</span>
                      <span aria-hidden="true">·</span>
                      <span>{b.unitsBooked} suite(s)</span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs pt-1">
                      <div>
                        <span className="text-[#94A0B2] block">Payment</span>
                        <span className="text-white font-mono">
                          {b.paymentReference} ({b.paymentStatus})
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[#94A0B2] block">Total</span>
                        <span className="text-white font-mono font-semibold tabular-nums block">
                          {formatUgx(b.totalUsd)}
                        </span>
                        <span className="text-[#D99B3B] font-mono text-[11px] tabular-nums">
                          ≈ {formatUsd(b.totalUsd)} USD
                        </span>
                      </div>
                    </div>
                  </div>

                  {isConfirmed && (
                    <div className="pt-3 border-t border-white/10 flex justify-end">
                      <button
                        type="button"
                        disabled={cancellingId === b.id}
                        onClick={() => handleCancelReservation(b.id)}
                        className="px-3.5 py-2 text-xs font-medium text-red-300 border border-red-500/30 rounded-lg hover:bg-red-500/10 transition-colors disabled:opacity-50"
                      >
                        {cancellingId === b.id ? 'Cancelling...' : 'Cancel Reservation'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
