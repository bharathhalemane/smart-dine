import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { customerApi } from "../api/customerApi";

export function ScanPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) return;

    let active = true;
    void customerApi.scan(token).then(
      () => active && navigate("/menu", { replace: true }),
      () => active && setError("This table link is invalid or has expired. Scan its QR code again."),
    );

    return () => { active = false; };
  }, [token, navigate]);

  if (!token) {
    return (
      <main className="mx-auto max-w-xl p-5">
        <h1 className="text-xl font-semibold">Scan your table’s QR code to order</h1>
        <p className="mt-2 text-stone-600">
          A table link should look like <code>/t/…</code>.
        </p>
      </main>
    );
  }

  return <main className="mx-auto max-w-xl p-5">{error || "Opening your table…"}</main>;
}