import { Alert, AppShell, Button, Card } from "@qr/ui";
import { useAuth } from "../auth/AuthContext";
import { ResendVerification } from "../components/ResendVerification";

export const Home = () => {
  const { user, signOut } = useAuth();
  if (!user) return null;
  return (
    <AppShell title="QR Order" actions={<Button variant="secondary" onClick={() => void signOut()}>Sign out</Button>}>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card className="sm:col-span-2 lg:col-span-3">
          <h2 className="text-lg font-semibold">Hello, {user.name}</h2>
          <p className="mt-1 text-sm text-stone-600">{user.email}</p>
        </Card>
        {!user.emailVerified && (
          <Card className="sm:col-span-2 lg:col-span-3">
            <Alert tone="info" className="mb-4">
              Please confirm your email address. We sent you a link when you signed up.
            </Alert>
            <div className="sm:max-w-xs"><ResendVerification email={user.email} /></div>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
