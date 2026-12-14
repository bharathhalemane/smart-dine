import type { StaffOrderDetail } from "@qr/api";

export function OrderAuditPanel({
  detail,
  loading,
}: {
  detail?: StaffOrderDetail;
  loading: boolean;
}) {
  if (loading) {
    return <p className="border-t pt-3 text-sm text-stone-600">Loading audit…</p>;
  }

  if (!detail) {
    return (
      <p className="border-t pt-3 text-sm text-stone-600">
        Audit details are unavailable. Close and reopen the audit to retry.
      </p>
    );
  }

  return (
    <section className="space-y-3 border-t pt-3">
      <h4 className="font-medium">Order audit</h4>
      <p className="text-sm text-stone-600">
        Payment source: {detail.paymentSource === "PLATFORM_PAID" ? "Platform" : "Restaurant"}
      </p>

      {detail.history.length === 0 ? (
        <p className="text-sm text-stone-600">No status changes recorded.</p>
      ) : (
        <ol className="space-y-2">
          {detail.history.map((event, index) => (
            <li key={`${event.at}-${index}`} className="text-sm">
              <p>
                {event.from.replaceAll("_", " ")} →{" "}
                <strong>{event.to.replaceAll("_", " ")}</strong>
              </p>
              <p className="text-stone-600">
                {event.actorName || event.actorType} · {new Date(event.at).toLocaleString()}
              </p>
              {event.reason && <p>Reason: {event.reason}</p>}
            </li>
          ))}
        </ol>
      )}

      {detail.cancelReason && (
        <p className="text-sm text-red-700">Cancellation reason: {detail.cancelReason}</p>
      )}

      {detail.lineReports.length > 0 && (
        <div className="space-y-2">
          <h5 className="text-sm font-medium">Unavailable item reports</h5>
          {detail.lineReports.map((report, index) => (
            <p key={`${report.at}-${index}`} className="text-sm text-red-700">
              {report.itemName}: {report.reason} · {report.reportedByName || report.reportedBy}
              {" · "}{new Date(report.at).toLocaleString()}
            </p>
          ))}
        </div>
      )}
    </section>
  );
}
