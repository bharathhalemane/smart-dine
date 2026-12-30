import { Link } from "react-router-dom";
import { Bullets, Doc, Part } from "../components/Doc";
import { usePageTitle } from "../hooks";
import { platformFee, site } from "../site";

const Mail = () => <a href={`mailto:${site.email}`} className="font-semibold text-brand-700 underline underline-offset-2">{site.email}</a>;

export const Terms = () => {
  usePageTitle("Terms and conditions");
  return (
    <Doc
      title="Terms and conditions"
      intro={`These terms apply when you use ${site.name} (${site.domain}), run by ${site.legalName}, as a guest ordering at a restaurant or as a restaurant using the service.`}
    >
      <Part title="What the service is">
        <p>{site.name} lets a restaurant put a QR code on its tables. Guests scan it, order from the restaurant's menu and pay the bill from their phone. The restaurant uses {site.name} to receive orders, serve them and settle bills. Food is prepared and served by the restaurant at the table. {site.name} does not cook, sell or deliver food, and nothing is shipped.</p>
      </Part>
      <Part title="Guests">
        <Bullets items={[
          "Menu items, prices and taxes are set by the restaurant. We show them as the restaurant has entered them.",
          "An order is a request to the restaurant. The restaurant can decline an order, for example when an item has run out. A declined order is not billed.",
          "Each guest has their own bill. You pay for what you ordered, plus the platform fee described below.",
          "Please check your order and bill before paying.",
        ]} />
      </Part>
      <Part title="Platform fee">
        <p>Each guest bill carries one separate line called Platform fee: {platformFee.base} plus {platformFee.gst}, which is {platformFee.amount}. It is shown before you pay, applies to cash and online payments alike, and is separate from the food price and the restaurant's tax. If a whole bill is refunded, the platform fee on it is refunded too (see the <Link to="/refunds" className="font-semibold text-brand-700 underline underline-offset-2">refund policy</Link>).</p>
      </Part>
      <Part title="Payments">
        <p>Online payments are processed by Razorpay Software Private Limited. Your card, UPI or bank details are entered on Razorpay's secure payment page and are never stored by us. Payments made online are collected on behalf of the restaurant and transferred to the restaurant's bank account. Cash and counter payments are recorded by the restaurant's staff, who give you the bill.</p>
      </Part>
      <Part title="Restaurants">
        <Bullets items={[
          "You are responsible for your menu, prices, food quality, hygiene, licences and the taxes charged to your guests, including GST.",
          "You must give accurate business, tax and bank details. We may pause online payments to your restaurant while details are missing or being verified.",
          "Staff accounts are your responsibility. Keep sign-in details private and remove access for people who leave.",
          "Platform fees collected on bills you settle directly (cash or UPI at the counter) are owed to us and may be netted against your next online transfer or shown as a balance due on your statement.",
        ]} />
      </Part>
      <Part title="Using the service">
        <p>Do not misuse the service, try to break or probe it, place false orders, or use another person's account. We may suspend access to protect guests, restaurants or the service.</p>
      </Part>
      <Part title="Availability and liability">
        <p>We work to keep the service available, but it may be interrupted for maintenance or reasons outside our control. To the extent the law allows, our liability for any claim about the service is limited to the platform fees paid for the bill concerned. We are not responsible for the food, its quality or the restaurant's service, which are the restaurant's responsibility.</p>
      </Part>
      <Part title="Changes, law and contact">
        <p>We may update these terms and will show the new effective date on this page. These terms are governed by the laws of India, and the courts at {site.city}, {site.state} have jurisdiction. Questions: <Mail />.</p>
      </Part>
    </Doc>
  );
};

export const Privacy = () => {
  usePageTitle("Privacy policy");
  return (
    <Doc
      title="Privacy policy"
      intro={`${site.legalName} runs ${site.name}. This page explains what we collect, why, and the choices you have.`}
    >
      <Part title="What we collect">
        <p><strong>Guests.</strong> We do not ask guests to create an account. When you scan a table's QR code we create an anonymous session for that table visit, stored in a cookie on your phone. We keep what you order, the bill, the payments made and, if you choose to give one, a name to tell guests at the same table apart.</p>
        <p><strong>Restaurant owners and staff.</strong> Name, email address, phone number, role and a securely hashed password. Owners also give business details: legal name, address, GSTIN, PAN and bank account details used for payouts. Sensitive identifiers such as GSTIN and PAN are stored encrypted.</p>
        <p><strong>Technical data.</strong> Basic logs such as time, page requested and network address, used to keep the service secure and working.</p>
      </Part>
      <Part title="Payments">
        <p>Online payments are made on Razorpay's payment page. We do not receive or store card numbers, UPI PINs or net-banking details. We receive the payment result, amount and a payment reference.</p>
      </Part>
      <Part title="How we use it">
        <Bullets items={[
          "to take, prepare and serve orders, and to prepare and print bills;",
          "to record payments, transfer money to restaurants and prepare statements and invoices;",
          "to send account emails such as verification, password reset, staff invitations and a daily summary to owners;",
          "to keep the service secure, prevent misuse and fix problems.",
        ]} />
        <p>We do not sell personal information and we do not use it for advertising.</p>
      </Part>
      <Part title="Who sees it">
        <p>A restaurant sees the orders, bills and payments for its own tables and no other restaurant's. Service providers who help us run {site.name}, such as Razorpay for payments and email and hosting providers, see only what they need to do that work. We may share information when the law requires it.</p>
      </Part>
      <Part title="Cookies">
        <p>We use only the cookies the service needs: the guest table session, and the sign-in session for restaurant staff. We do not use advertising cookies.</p>
      </Part>
      <Part title="How long we keep it">
        <p>Bills and payment records are kept for as long as accounting and tax rules require. Other information is kept while the account or table session is active and for a reasonable time afterwards.</p>
      </Part>
      <Part title="Your rights and contact">
        <p>You can ask to see, correct or delete the personal information we hold about you, or withdraw consent, subject to records we must keep by law. Write to <Mail />. Our grievance officer is {site.grievanceOfficer}, at the same address, and we aim to reply within 7 working days.</p>
      </Part>
    </Doc>
  );
};

export const Refunds = () => {
  usePageTitle("Refunds and cancellation");
  return (
    <Doc
      title="Refunds and cancellation"
      intro="How cancellations and refunds work when you order and pay through SmartDine. Food and service are the restaurant's, so the restaurant decides most refunds, and we make sure they reach you."
    >
      <Part title="Cancelling an order">
        <Bullets items={[
          "Before the kitchen accepts your order, you can cancel it or ask the staff to. You are not charged, or you get a full refund, including the platform fee.",
          "After the kitchen has accepted the order and started preparing it, cancellation is at the restaurant's discretion.",
          "If the restaurant cannot make an item, it is removed from your bill.",
        ]} />
      </Part>
      <Part title="Wrong, missing or unsatisfactory items">
        <p>Tell the staff at the table straight away. The restaurant can correct the order, remove the item from your bill or give a refund. If you have already paid online, an approved refund goes back to the same card, UPI account or bank account you paid with.</p>
      </Part>
      <Part title="The platform fee">
        <p>The {platformFee.amount} platform fee is refunded when the whole bill is refunded. If only some items on a bill are refunded, the platform fee stays, because the service was used for that bill.</p>
      </Part>
      <Part title="How long a refund takes">
        <p>Once a refund is approved, we start it within 2 working days. Your bank or payment provider then usually takes 5 to 7 working days to show it. Refunds for cash payments are handled by the restaurant at the table.</p>
      </Part>
      <Part title="Duplicate or failed payments">
        <p>If you were charged twice, or money left your account but the bill still shows as unpaid, it is returned to you automatically by the payment provider, usually within 5 to 7 working days. If it is not, write to us with the table, time and payment reference.</p>
      </Part>
      <Part title="Delivery">
        <p>{site.name} is a service used at the restaurant table. There is no shipping. Your food is served at your table by the restaurant.</p>
      </Part>
      <Part title="Contact for a refund">
        <p>Email <a href={`mailto:${site.email}`} className="font-semibold text-brand-700 underline underline-offset-2">{site.email}</a> with the restaurant name, table number, bill number and what went wrong, or see the <Link to="/contact" className="font-semibold text-brand-700 underline underline-offset-2">contact page</Link>.</p>
      </Part>
    </Doc>
  );
};
