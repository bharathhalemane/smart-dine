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
import { Settings } from "./hotel/Settings";




export function App() {
  return (
    <Routes>
      <Route element={<GuestOnly />}>
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
      </Route>
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/verify-email" element={<VerifyEmail/> } />
      <Route element={<RequireAuth/>}>
        <Route path="/" element={<Hotels />} />
        <Route path="/hotels/new" element={<CreateHotel />} />
        <Route path="/h/:hotelId" element={<HotelLayout/> }>
          <Route index element={<Overview/> } />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace/> } />
    </Routes>
  );
}
