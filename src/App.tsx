/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AddCustomerModal } from './components/AddCustomerModal';
import { CustomerDirectoryView } from './components/CustomerDirectoryView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { RentalCounterView } from './components/RentalCounterView';
import { ReturnBillModal } from './components/ReturnBillModal';
import { DEMO_CUSTOMERS, DEMO_RENTALS, SEED_CUSTOMERS, SEED_RENTALS } from './data/catalog';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './lib/firebase';
import type { Customer, Rental, ViewRoute } from './types/rental';
import { generateSafeId, getTodayIso } from './utils/format';

function VoltHammerApp() {
  const [activeView, setActiveView] = useState<ViewRoute>('counter');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  // Local preview state when signed out (faithfully matches Stitch designs out of the box)
  const [demoCustomers, setDemoCustomers] = useState<Customer[]>(DEMO_CUSTOMERS);
  const [demoRentals, setDemoRentals] = useState<Rental[]>(DEMO_RENTALS);

  // Cloud Firestore state when signed in
  const [cloudCustomers, setCloudCustomers] = useState<Customer[]>([]);
  const [cloudRentals, setCloudRentals] = useState<Rental[]>([]);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [workspaceSeeded, setWorkspaceSeeded] = useState<boolean | null>(null);

  // UI & Modal state
  const [returnTarget, setReturnTarget] = useState<Rental | null>(null);
  const [addCustomerOpen, setAddCustomerOpen] = useState(false);
  const [prefilledCustomerName, setPrefilledCustomerName] = useState('');
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  if (fatalError) {
    throw fatalError;
  }

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // Auth Readiness Gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const isCloudMode = Boolean(authReady && user && user.emailVerified);
  const uid = isCloudMode ? user!.uid : null;

  // Check one-time seed sentinel and attach bounded live Firestore listeners
  useEffect(() => {
    if (!uid) {
      setCloudCustomers([]);
      setCloudRentals([]);
      setWorkspaceSeeded(null);
      setCloudLoading(false);
      return;
    }

    setCloudLoading(true);
    let cancelled = false;
    const metaRef = doc(db, 'users', uid, 'meta', 'workspace');
    void getDoc(metaRef)
      .then((snap) => {
        if (!cancelled) {
          setWorkspaceSeeded(snap.exists());
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setFatalError(
            new Error(
              (() => {
                try {
                  handleFirestoreError(error, OperationType.GET, `users/${uid}/meta/workspace`);
                } catch (e) {
                  return e instanceof Error ? e.message : String(e);
                }
              })(),
            ),
          );
        }
      });

    const customersPath = `users/${uid}/customers`;
    const customersQuery = query(
      collection(db, customersPath),
      where('ownerId', '==', uid),
      limit(200),
    );

    const rentalsPath = `users/${uid}/rentals`;
    const rentalsQuery = query(
      collection(db, rentalsPath),
      where('ownerId', '==', uid),
      limit(200),
    );

    let customersReady = false;
    let rentalsReady = false;
    const finishLoading = () => {
      if (customersReady && rentalsReady && !cancelled) {
        setCloudLoading(false);
      }
    };

    const unsubCustomers = onSnapshot(
      customersQuery,
      (snapshot) => {
        const list: Customer[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Customer, 'id'>),
        }));
        list.sort((a, b) => a.name.localeCompare(b.name));
        setCloudCustomers(list);
        customersReady = true;
        finishLoading();
      },
      (error) => {
        setFatalError(
          new Error(
            (() => {
              try {
                handleFirestoreError(error, OperationType.LIST, customersPath);
              } catch (e) {
                return e instanceof Error ? e.message : String(e);
              }
            })(),
          ),
        );
      },
    );

    const unsubRentals = onSnapshot(
      rentalsQuery,
      (snapshot) => {
        const list: Rental[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Rental, 'id'>),
        }));
        list.sort((a, b) => `${b.date} ${b.entryTime}`.localeCompare(`${a.date} ${a.entryTime}`));
        setCloudRentals(list);
        rentalsReady = true;
        finishLoading();
      },
      (error) => {
        setFatalError(
          new Error(
            (() => {
              try {
                handleFirestoreError(error, OperationType.LIST, rentalsPath);
              } catch (e) {
                return e instanceof Error ? e.message : String(e);
              }
            })(),
          ),
        );
      },
    );

    return () => {
      cancelled = true;
      unsubCustomers();
      unsubRentals();
    };
  }, [uid]);

  const customers = isCloudMode ? cloudCustomers : demoCustomers;
  const rentals = isCloudMode ? cloudRentals : demoRentals;
  const activeCount = useMemo(
    () => rentals.filter((r) => r.status !== 'returned').length,
    [rentals],
  );
  const displayDateIso = isCloudMode ? getTodayIso() : '2026-12-26';

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Signed in. Your shop ledger now syncs to the cloud.');
    } catch (error) {
      console.error('Sign-in failed:', error);
      showToast('Sign-in was canceled or blocked. Please try again.');
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      showToast('Signed out.');
    } catch (error) {
      console.error('Sign-out failed:', error);
    }
  };

  // Explicit one-time sample data seeding (4 customers + 5 rentals + 1 sentinel = 10 writes max)
  const handleSeedSample = async () => {
    if (!uid || seeding) return;
    setSeeding(true);
    try {
      const batch = writeBatch(db);
      const idMap = new Map<string, string>();
      for (const c of SEED_CUSTOMERS) {
        const newId = generateSafeId('cust');
        idMap.set(c.id, newId);
        batch.set(doc(db, 'users', uid, 'customers', newId), {
          ownerId: uid,
          name: c.name,
          phone: c.phone,
          note: c.note,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      const today = getTodayIso();
      for (const r of SEED_RENTALS) {
        const newId = generateSafeId('rent');
        batch.set(doc(db, 'users', uid, 'rentals', newId), {
          ownerId: uid,
          toolId: r.toolId,
          toolName: r.toolName,
          customerId: r.customerId ? (idMap.get(r.customerId) ?? '') : '',
          customerName: r.customerName,
          date: today,
          entryTime: r.entryTime,
          ratePerHour: r.ratePerHour,
          hours: r.hours,
          totalAmount: r.totalAmount,
          status: r.status,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      batch.set(doc(db, 'users', uid, 'meta', 'workspace'), {
        ownerId: uid,
        seeded: true,
        createdAt: serverTimestamp(),
      });
      await batch.commit();
      setWorkspaceSeeded(true);
      showToast('Sample rental ledger loaded.');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}/meta/workspace`);
    } finally {
      setSeeding(false);
    }
  };

  const handleLogRental = async (payload: {
    toolId: string;
    toolName: string;
    customerId: string;
    customerName: string;
    date: string;
    entryTime: string;
    ratePerHour: number;
  }) => {
    const newId = generateSafeId('rent');
    if (isCloudMode && uid) {
      setSaving(true);
      try {
        const path = `users/${uid}/rentals/${newId}`;
        await setDoc(doc(db, 'users', uid, 'rentals', newId), {
          ownerId: uid,
          toolId: payload.toolId,
          toolName: payload.toolName,
          customerId: payload.customerId,
          customerName: payload.customerName,
          date: payload.date,
          entryTime: payload.entryTime,
          ratePerHour: payload.ratePerHour,
          hours: 1.0,
          totalAmount: payload.ratePerHour,
          status: 'active',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast(`Logged ${payload.toolName} for ${payload.customerName}.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `users/${uid}/rentals/${newId}`);
      } finally {
        setSaving(false);
      }
    } else {
      const next: Rental = {
        id: newId,
        ownerId: 'demo',
        toolId: payload.toolId,
        toolName: payload.toolName,
        customerId: payload.customerId,
        customerName: payload.customerName,
        date: payload.date,
        entryTime: payload.entryTime,
        ratePerHour: payload.ratePerHour,
        hours: 1.0,
        totalAmount: payload.ratePerHour,
        status: 'active',
      };
      setDemoRentals((prev) => [next, ...prev]);
      showToast(`Logged ${payload.toolName} for ${payload.customerName}.`);
    }
  };

  const handleConfirmReturn = async (
    rentalId: string,
    hours: number,
    totalAmount: number,
  ) => {
    if (isCloudMode && uid) {
      setSaving(true);
      try {
        await updateDoc(doc(db, 'users', uid, 'rentals', rentalId), {
          hours,
          totalAmount,
          status: 'returned',
          updatedAt: serverTimestamp(),
        });
        setReturnTarget(null);
        showToast(`Marked returned • $${totalAmount.toFixed(2)} billed.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/rentals/${rentalId}`);
      } finally {
        setSaving(false);
      }
    } else {
      setDemoRentals((prev) =>
        prev.map((r) =>
          r.id === rentalId ? { ...r, status: 'returned', hours, totalAmount } : r,
        ),
      );
      setReturnTarget(null);
      showToast(`Marked returned • $${totalAmount.toFixed(2)} billed.`);
    }
  };

  const handleSaveCustomer = async (data: { name: string; phone: string; note: string }) => {
    const newId = generateSafeId('cust');
    if (isCloudMode && uid) {
      setSaving(true);
      try {
        await setDoc(doc(db, 'users', uid, 'customers', newId), {
          ownerId: uid,
          name: data.name,
          phone: data.phone,
          note: data.note,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setAddCustomerOpen(false);
        showToast(`Added ${data.name} to directory.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `users/${uid}/customers/${newId}`);
      } finally {
        setSaving(false);
      }
    } else {
      const next: Customer = {
        id: newId,
        ownerId: 'demo',
        name: data.name,
        phone: data.phone,
        note: data.note,
      };
      setDemoCustomers((prev) => [next, ...prev]);
      setAddCustomerOpen(false);
      showToast(`Added ${data.name} to directory.`);
    }
  };

  const handleStartRentalForCustomer = (customerName: string) => {
    setPrefilledCustomerName(customerName);
    setActiveView('counter');
  };

  const showSeedButton = isCloudMode && workspaceSeeded === false && rentals.length === 0 && customers.length === 0;

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col industrial-canvas text-ink">
      <Header
        activeView={activeView}
        onNavigate={setActiveView}
        displayDateIso={displayDateIso}
        activeCount={activeCount}
        user={user}
        authReady={authReady}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      {activeView === 'counter' ? (
        <RentalCounterView
          rentals={rentals}
          customers={customers}
          displayDateIso={displayDateIso}
          referenceDateForElapsed={isCloudMode ? undefined : '2026-12-26'}
          prefilledCustomerName={prefilledCustomerName}
          onClearPrefilledCustomer={() => setPrefilledCustomerName('')}
          saving={saving}
          loading={cloudLoading}
          showSeedButton={showSeedButton}
          seeding={seeding}
          onSeedSample={handleSeedSample}
          onLogRental={handleLogRental}
          onOpenReturn={setReturnTarget}
        />
      ) : (
        <CustomerDirectoryView
          customers={customers}
          rentals={rentals}
          loading={cloudLoading}
          onOpenAddCustomer={() => setAddCustomerOpen(true)}
          onStartRentalForCustomer={handleStartRentalForCustomer}
          onOpenReturn={setReturnTarget}
          showSeedButton={showSeedButton}
          seeding={seeding}
          onSeedSample={handleSeedSample}
        />
      )}

      <footer className="border-t border-surface-border px-4 sm:px-9 py-2 flex flex-wrap justify-between items-center gap-2 font-mono text-[0.65rem] text-ink-muted bg-surface shrink-0">
        <span>{isCloudMode ? `Cloud Sync Active — ${user?.email ?? ''}` : 'Local Preview — Sign in to save ledger'}</span>
        <span>Volt &amp; Hammer — Tool Rental Counter</span>
      </footer>

      <ReturnBillModal
        rental={returnTarget}
        saving={saving}
        onClose={() => setReturnTarget(null)}
        onConfirm={handleConfirmReturn}
      />

      <AddCustomerModal
        open={addCustomerOpen}
        saving={saving}
        onClose={() => setAddCustomerOpen(false)}
        onSave={handleSaveCustomer}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-12 right-6 z-50 px-4 py-2.5 bg-surface-subtle text-ink border border-accent rounded-[6px] font-mono text-[0.74rem] flex items-center gap-2 panel-shadow"
        >
          <span className="material-symbols-outlined text-[18px] text-accent" aria-hidden="true">
            check_circle
          </span>
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <VoltHammerApp />
    </ErrorBoundary>
  );
}
