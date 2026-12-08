import { useEffect } from 'react';
import { HashRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { BottomNav, type NavItem } from './components/BottomNav';
import { PhoneFrame } from './components/PhoneFrame';
import type { Role } from './domain/types';
import { ROLE_LABELS } from './domain/status';
import { StoreProvider, useStore } from './state/store';
import { RoleSelect } from './screens/RoleSelect';
import { RenterHome } from './screens/renter/RenterHome';
import { RenterContract } from './screens/renter/RenterContract';
import { RenterPickup } from './screens/renter/RenterPickup';
import { RenterDeposit } from './screens/renter/RenterDeposit';
import { RenterDispute } from './screens/renter/RenterDispute';
import { OfficeDashboard } from './screens/office/OfficeDashboard';
import { OfficeRentals } from './screens/office/OfficeRentals';
import { OfficePickupInspection } from './screens/office/OfficePickupInspection';
import { OfficeReturnInspection } from './screens/office/OfficeReturnInspection';
import { OfficeEvidence } from './screens/office/OfficeEvidence';
import { OfficeSettlement } from './screens/office/OfficeSettlement';
import { ReviewerQueue } from './screens/reviewer/ReviewerQueue';
import { ReviewerCase } from './screens/reviewer/ReviewerCase';

const NAV: Record<Role, NavItem[]> = {
  renter: [
    { to: '/renter', label: 'الرئيسية', icon: 'home', end: true },
    { to: '/renter/contract', label: 'العقد', icon: 'document' },
    { to: '/renter/deposit', label: 'الوديعة', icon: 'wallet' },
    { to: '/renter/dispute', label: 'الرد', icon: 'reply' },
  ],
  office: [
    { to: '/office', label: 'الرئيسية', icon: 'home', end: true },
    { to: '/office/rentals', label: 'الملفات', icon: 'list' },
    { to: '/office/evidence', label: 'الفحص', icon: 'inspect' },
    { to: '/office/settlement', label: 'التسوية', icon: 'settle' },
  ],
  reviewer: [
    { to: '/reviewer/cases', label: 'القضايا', icon: 'list' },
    { to: '/reviewer/summary', label: 'الملخص', icon: 'summary' },
  ],
};

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function PortalLayout({ role }: { role: Role }) {
  const { state, dispatch } = useStore();
  useEffect(() => {
    if (state.role !== role) dispatch({ type: 'SWITCH_ROLE', role });
  }, [role, state.role, dispatch]);

  return (
    <PhoneFrame portalLabel={`بوابة ${ROLE_LABELS[role]}`} nav={<BottomNav label={`تنقل بوابة ${ROLE_LABELS[role]}`} items={NAV[role]} />}>
      <Outlet />
    </PhoneFrame>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <ScrollToTop />
        <Routes>
          <Route
            path="/"
            element={
              <PhoneFrame>
                <RoleSelect />
              </PhoneFrame>
            }
          />
          <Route path="/renter" element={<PortalLayout role="renter" />}>
            <Route index element={<RenterHome />} />
            <Route path="contract" element={<RenterContract />} />
            <Route path="pickup" element={<RenterPickup />} />
            <Route path="deposit" element={<RenterDeposit />} />
            <Route path="dispute" element={<RenterDispute />} />
          </Route>
          <Route path="/office" element={<PortalLayout role="office" />}>
            <Route index element={<OfficeDashboard />} />
            <Route path="rentals" element={<OfficeRentals />} />
            <Route path="rentals/:id/pickup" element={<OfficePickupInspection />} />
            <Route path="rentals/:id/return" element={<OfficeReturnInspection />} />
            <Route path="evidence" element={<OfficeEvidence />} />
            <Route path="settlement" element={<OfficeSettlement />} />
            <Route path="settlement/:id" element={<OfficeSettlement />} />
          </Route>
          <Route path="/reviewer" element={<PortalLayout role="reviewer" />}>
            <Route index element={<Navigate to="cases" replace />} />
            <Route path="cases" element={<ReviewerQueue mode="queue" />} />
            <Route path="cases/:id" element={<ReviewerCase />} />
            <Route path="summary" element={<ReviewerQueue mode="summary" />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </HashRouter>
    </StoreProvider>
  );
}
