/**
 * Firestore Security Rules Test Spec — Volt & Hammer Rental Counter
 * Verifies the "Dirty Dozen" adversarial payloads defined in security_spec.md.
 */

export interface SecurityTestCase {
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  existing?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED' | 'ALLOWED';
}

export const dirtyDozenCases: SecurityTestCase[] = [
  {
    name: '1. Unauthenticated read of customer PII',
    operation: 'get',
    path: '/users/u1/customers/c1',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Cross-user read by u2 on u1 customer',
    operation: 'get',
    path: '/users/u1/customers/c1',
    auth: { uid: 'u2', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Unverified email write',
    operation: 'create',
    path: '/users/u1/customers/c1',
    auth: { uid: 'u1', email_verified: false },
    payload: { ownerId: 'u1', name: 'Test', phone: '123', note: '', createdAt: 'request.time', updatedAt: 'request.time' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Owner spoofing on create',
    operation: 'create',
    path: '/users/u1/rentals/r1',
    auth: { uid: 'u1', email_verified: true },
    payload: { ownerId: 'u2', toolId: '', toolName: 'Drill', customerId: '', customerName: 'Walk-in', date: '2026-12-26', entryTime: '09:00', ratePerHour: 6, hours: 1, totalAmount: 6, status: 'active', createdAt: 'request.time', updatedAt: 'request.time' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Shadow field injection on customer create',
    operation: 'create',
    path: '/users/u1/customers/c1',
    auth: { uid: 'u1', email_verified: true },
    payload: { ownerId: 'u1', name: 'Karthik', phone: '98450-11234', note: 'Trade', isAdmin: true, createdAt: 'request.time', updatedAt: 'request.time' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Oversized document ID poisoning',
    operation: 'create',
    path: `/users/u1/customers/${'a'.repeat(130)}`,
    auth: { uid: 'u1', email_verified: true },
    payload: { ownerId: 'u1', name: 'Long ID', phone: '', note: '', createdAt: 'request.time', updatedAt: 'request.time' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Invalid date/time format',
    operation: 'create',
    path: '/users/u1/rentals/r1',
    auth: { uid: 'u1', email_verified: true },
    payload: { ownerId: 'u1', toolId: '', toolName: 'Drill', customerId: '', customerName: 'Walk-in', date: '26/12/2026', entryTime: '9am', ratePerHour: 6, hours: 1, totalAmount: 6, status: 'active', createdAt: 'request.time', updatedAt: 'request.time' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Negative hourly rate',
    operation: 'create',
    path: '/users/u1/rentals/r1',
    auth: { uid: 'u1', email_verified: true },
    payload: { ownerId: 'u1', toolId: '', toolName: 'Drill', customerId: '', customerName: 'Walk-in', date: '2026-12-26', entryTime: '09:00', ratePerHour: -5, hours: 1, totalAmount: 0, status: 'active', createdAt: 'request.time', updatedAt: 'request.time' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Client-spoofed createdAt timestamp',
    operation: 'create',
    path: '/users/u1/customers/c1',
    auth: { uid: 'u1', email_verified: true },
    payload: { ownerId: 'u1', name: 'Karthik', phone: '98450-11234', note: '', createdAt: '2020-01-01T00:00:00Z', updatedAt: 'request.time' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Orphaned customer reference',
    operation: 'create',
    path: '/users/u1/rentals/r1',
    auth: { uid: 'u1', email_verified: true },
    payload: { ownerId: 'u1', toolId: '', toolName: 'Drill', customerId: 'nonexistent-customer', customerName: 'Ghost', date: '2026-12-26', entryTime: '09:00', ratePerHour: 6, hours: 1, totalAmount: 6, status: 'active', createdAt: 'request.time', updatedAt: 'request.time' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Reopening a returned rental (terminal state bypass)',
    operation: 'update',
    path: '/users/u1/rentals/r1',
    auth: { uid: 'u1', email_verified: true },
    existing: { ownerId: 'u1', status: 'returned' },
    payload: { status: 'active', updatedAt: 'request.time' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Type poisoning on update (hours as string)',
    operation: 'update',
    path: '/users/u1/rentals/r1',
    auth: { uid: 'u1', email_verified: true },
    existing: { ownerId: 'u1', status: 'active' },
    payload: { hours: 'two', totalAmount: 12, status: 'returned', updatedAt: 'request.time' },
    expected: 'PERMISSION_DENIED',
  },
];
