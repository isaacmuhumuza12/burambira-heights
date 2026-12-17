/**
 * Dirty Dozen Security Rules Test Specification for Burambira Heights
 * Verifies that all 12 adversarial payloads against bookings, room_holds,
 * inquiries, and admins fail validation / return PERMISSION_DENIED.
 */
export const DIRTY_DOZEN_PAYLOADS = [
  {
    name: '1. Identity Spoof on Booking Create',
    actorUid: 'guest_1',
    collection: 'bookings/BH-101',
    payload: { userId: 'other_user_uid', status: 'confirmed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Orphan Booking Without Atomic RoomHold',
    actorUid: 'guest_1',
    collection: 'bookings/BH-102',
    batchIncludesHold: false,
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Orphan RoomHold Without Atomic Booking',
    actorUid: 'guest_1',
    collection: 'room_holds/BH-103',
    batchIncludesBooking: false,
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Shadow Field Injection (isVipFreeUpgrade)',
    actorUid: 'guest_1',
    collection: 'bookings/BH-104',
    payload: { isVipFreeUpgrade: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Unverified Email Write',
    actorUid: 'guest_unverified',
    emailVerified: false,
    collection: 'bookings/BH-105',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. PII Cross-Read (get another guest booking)',
    actorUid: 'guest_2',
    operation: 'get',
    target: 'bookings/BH-101',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. PII Unfiltered List Query',
    actorUid: 'guest_2',
    operation: 'list',
    target: 'bookings',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Path Variable ID Poisoning',
    actorUid: 'guest_1',
    collection: 'bookings/bad id with spaces $$',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Client Timestamp Forgery',
    actorUid: 'guest_1',
    collection: 'bookings/BH-109',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Total Price Tampering on Update',
    actorUid: 'guest_1',
    operation: 'update',
    target: 'bookings/BH-101',
    payload: { totalUsd: 1 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Terminal State Resurrection (cancelled -> confirmed)',
    actorUid: 'guest_1',
    operation: 'update',
    target: 'bookings/BH-CANCELLED',
    payload: { status: 'confirmed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Admin Privilege Escalation',
    actorUid: 'guest_1',
    operation: 'set',
    target: 'admins/guest_1',
    payload: { role: 'superadmin' },
    expected: 'PERMISSION_DENIED',
  },
] as const;
