import { Navigate, Route, Routes } from "react-router-dom";
import { GuestOnly, RequireAuth } from "./auth/guards";

import { Register } from "./pages/Register";
import { Login } from "./pages/Login";

import { ForgotPassword } from "./pages/ForgotPassword";
import { ResetPassword } from "./pages/ResetPassword";

import { VerifyEmail } from "./pages/VerifyEmail";

import { CreateHotel } from "./pages/CreateHotel";
import { Hotels } from "./pages/Hotels";
import { HotelLayout } from "./hotel/HotelLayout";
import { Overview } from "./hotel/Overview";
import { AccessSettings, BillingSettings, GeneralSettings, PaymentsSettings,PayoutSettings, Settings } from "./hotel/Settings";

import { AcceptInvitation } from "./pages/AcceptInvitation";
import { StaffPage } from "./staff/StaffPage";

import { TablesPage } from "./tables/TablesPage";
import { TableQrPage } from "./tables/TableQrPage";
import { QrSheetPage } from "./tables/QrSheetPage";

import { KitchenPage } from "./kitchen/KitchenPage";
import { FloorPage } from "./floor/FloorPage";
import { PrintBillPage } from "./floor/PrintBillPage";
import { TableBillPage } from "./floor/TableBillPage";
import { ServicePage } from "./waiter/ServicePage";

import { MenuPage } from "./menu/MenuPage";
import { AvailabilityPage } from "./menu/AvailabilityPage";
import { ItemEditor } from "./menu/ItemEditor";



export function App() {
  return (
    <Routes>
      <Route element={<GuestOnly />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
      </Route>
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="/accept-invitation" element={ <AcceptInvitation />}/>
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route element={<RequireAuth/>}>
        <Route path="/" element={<Hotels />} />
        <Route path="/hotels/new" element={<CreateHotel />} />
        <Route path="/h/:hotelId" element={<HotelLayout/> }>
          <Route index element={<Overview />} />
          <Route path="menu" element={<MenuPage />} />
          <Route path="kitchen" element={<KitchenPage />} />
          <Route path="service" element={ <ServicePage />} />
          <Route path="floor" element={<FloorPage />} />
          <Route path="floor/:sessionId" element={<TableBillPage />} />
          <Route path="floor/:sessionId/print" element={<PrintBillPage />} />
          <Route path="menu/items/new" element={<ItemEditor />} />
          <Route path="menu/items/:itemId" element={<ItemEditor />} />
          <Route path="availability" element={ <AvailabilityPage />} />
          <Route path="tables" element={<TablesPage />} />
          <Route path="tables/qr-sheet" element={<QrSheetPage />} />
          <Route path="tables/:tableId" element={ <TableQrPage/>} />
          <Route path="staff" element={<StaffPage />}/>
          <Route path="settings" element={<Settings />}>
          <Route index element={<GeneralSettings/>}/>
            <Route path="access" element={<AccessSettings/>}/>
            <Route path="billing" element={<BillingSettings/>}/>
            <Route path="payments" element={<PaymentsSettings />}/>
            <Route path="payouts" element={<PayoutSettings />}/>
          </Route>
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace/> } />
    </Routes>
  );
}
