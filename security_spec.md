# Burambira Heights Firestore Security Specification

## 1. Data Invariants
1. **Identity Integrity**: Every `bookings/{bookingId}`, `room_holds/{holdId}`, and `inquiries/{inquiryId}` document must store `userId == request.auth.uid` on creation, and `userId` is immutable on update.
2. **Email Verification**: All authenticated write operations require `request.auth.token.email_verified == true`.
3. **Atomic Reservation Sync**: A `bookings/{bookingId}` document cannot be created unless an accompanying `room_holds/{bookingId}` document is written in the same atomic batch (`existsAfter`), and vice versa (`existsAfter` on `bookings/{bookingId}`).
4. **PII Isolation**: Guest contact details (`guestName`, `guestEmail`, `guestPhone`, `paymentReference`) reside strictly in `bookings/{bookingId}` and `inquiries/{inquiryId}`, readable only by the owning guest (`resource.data.userId == request.auth.uid`) or a verified admin. `room_holds/{holdId}` contains zero PII.
5. **Terminal State Locking**: Once a booking or hold reaches `status == 'cancelled'`, non-admin users cannot revert or mutate it.
6. **Temporal Integrity**: `createdAt == request.time` on create, `createdAt` is immutable on update, and `updatedAt == request.time` on create and update.
7. **Strict Key & Size Bounds**: Every document write validates exact required and allowed keys (`hasAll` + `hasOnly`), string `.size()` bounds, numeric range bounds, and `isValidId()` regex checks on path variables.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Identity Spoof**: Creating a booking with `userId: "other_user_uid"` while signed in as `guest_1`.
2. **Orphan Booking**: Creating `bookings/BH-101` without atomically creating `room_holds/BH-101` in the same batch.
3. **Orphan Hold**: Creating `room_holds/BH-101` without atomically creating `bookings/BH-101` in the same batch.
4. **Shadow Field Injection**: Creating a booking with an extra undocumented field `isVipFreeUpgrade: true`.
5. **Unverified Email Write**: Attempting to create a booking or inquiry when `request.auth.token.email_verified == false`.
6. **PII Cross-Read (`get`)**: Authenticated `guest_2` reading `bookings/BH-101` owned by `guest_1`.
7. **PII Unfiltered List**: Authenticated `guest_2` running an unfiltered `list` query on `bookings` without `where('userId', '==', 'guest_2')`.
8. **ID Poisoning**: Creating `bookings/../../admin` or a 500-character invalid document ID.
9. **Client Timestamp Forgery**: Creating a booking with a backdated `createdAt` timestamp instead of `serverTimestamp()`.
10. **Price / Total Tampering on Update**: Guest updating `totalUsd` or `paymentStatus` after creation instead of only `status: 'cancelled'`.
11. **Terminal State Resurrection**: Guest attempting to update a `cancelled` booking back to `status: 'confirmed'`.
12. **Admin Privilege Escalation**: Guest attempting to write to `/admins/{uid}` or spoof `email` without `email_verified`.
