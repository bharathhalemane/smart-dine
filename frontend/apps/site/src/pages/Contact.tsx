import { Mail, MapPin, Phone } from "lucide-react";
import { Doc, Part } from "../components/Doc";
import { usePageTitle } from "../hooks";
import { site } from "../site";

export const Contact = () => {
  usePageTitle("Contact us");
  return (
    <Doc
      title="Contact us"
      intro="Questions about a bill or a refund, or want SmartDine in your restaurant? Write or call and we will reply within 2 working days."
    >
      <Part title="Support and sales">
        <ul className="space-y-3">
          <li className="flex gap-3"><Mail className="mt-0.5 size-5 shrink-0 text-brand-600" aria-hidden />
            <a href={`mailto:${site.email}`} className="font-semibold text-brand-700 underline underline-offset-2">{site.email}</a></li>
          <li className="flex gap-3"><Phone className="mt-0.5 size-5 shrink-0 text-brand-600" aria-hidden />
            <span>{site.phone}</span></li>
          <li className="flex gap-3"><MapPin className="mt-0.5 size-5 shrink-0 text-brand-600" aria-hidden />
            <address className="not-italic">
              {site.legalName}<br />{site.addressLine}<br />{site.city}, {site.state} {site.pincode}
            </address></li>
        </ul>
      </Part>
      <Part title="About a bill or refund">
        <p>Please include the restaurant name, table number, bill number and the payment reference, so we can find it quickly.</p>
      </Part>
      <Part title="Complaints">
        <p>Our grievance officer is {site.grievanceOfficer}. Write to the email address above with "Grievance" in the subject.</p>
      </Part>
    </Doc>
  );
};
