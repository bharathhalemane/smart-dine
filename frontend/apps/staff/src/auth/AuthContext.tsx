import type { User } from "@qr/api";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, auth, setSignedOutListener } from "../api";

type Status = "loading" | "signedOut" | "signedIn";

interface AuthState {
    status: Status;
    user: User | null;
    signIn: (email: string, password: string) => Promise<void>;
    signOut: () => Promise<void>;
    reloadUser: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [status, setStatus] = useState<Status>("loading");
    const [user, setUser] = useState<User | null>(null);

    useEffect(() => {
        let alive = true;
        setSignedOutListener(() => {
            setUser(null);
            setStatus("signedOut");

        })
        
        api
            .restoreSession()
            .then((session) => {
                if (!alive) return;
                setUser(session?.user ?? null);
                setStatus(session ? "signedIn" : "signedOut");
            })
            .catch(() => {
                if (alive) setStatus("signedOut");
            });
        return () => {
            alive = false;
        };
    }, []);

    const signIn = useCallback(async (email: string, password: string) => {
        const session = await api.login(email, password);
        setUser(session.user);
        setStatus("signedIn");
    }, []);

    const signOut = useCallback(async () => {
        try {
            await api.logout();
        } catch {
            
        } finally {
            setUser(null);
            setStatus("signedOut");
        }
    }, []);

    const reloadUser = useCallback(async () => {
        setUser(await auth.me());
    }, []);

    const value = useMemo(
        () => ({ status, user, signIn, signOut, reloadUser }),
        [status, user, signIn, signOut, reloadUser],
    );
    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>    
}

export const useAuth = (): AuthState => {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
    return ctx;
}