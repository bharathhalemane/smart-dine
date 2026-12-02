import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "./AuthContext";
import { FullScreenMessage } from "../components/FullScreenMessage";



export const RequireAuth = () => {
    const { status } = useAuth();
    const location = useLocation();
    if (status === "loading") return <FullScreenMessage>Loading...</FullScreenMessage>;
    if (status === "signedOut") {
        return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
    }
    return <Outlet />;
}

export const GuestOnly = () => {
    const {status} = useAuth();
    if (status === "loading") return <FullScreenMessage>Loading...</FullScreenMessage>
    if (status === "signedIn") return <Navigate to="/" replace />
    return <Outlet/>
}

export const safeReturnPath = (value: unknown): string => {
    return typeof value === "string" && value.startsWith("/") && !value.startsWith("//") ? value : "/";
}