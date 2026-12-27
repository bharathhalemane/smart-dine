import { ClipboardList, ReceiptText, Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { newIdempotencyKey } from "@qr/api";
import { Alert, Button, Spinner, cn } from "@qr/ui";
import { customerApi } from "../api/customerApi";
import type { CartLine, PaymentSource, PublicMenu, PublicMenuItem } from "../api/customerApi";
import { CartBar } from "../components/CartBar";
import { CartPanel, type CartEntry } from "../components/CartPanel";
import { CategoryTabs } from "../components/CategoryTabs";
import { CustomizeSheet } from "../components/CustomizeSheet";
import { MenuItemRow } from "../components/MenuItemRow";
import { Sheet } from "../components/Sheet";

export const lineKey = (line: CartLine) =>
  `${line.itemId}|${line.variantId ?? ""}|${[...line.optionIds].sort().join(",")}`;

const simpleLine = (item: PublicMenuItem): CartLine => ({ itemId: item.id, variantId: null, optionIds: [], quantity: 1, note: null });

export function MenuPage() {
  const navigate = useNavigate();
  const [menu, setMenu] = useState<PublicMenu>();
  const [menuError, setMenuError] = useState("");
  const [menuAttempt, setMenuAttempt] = useState(0);
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [totalMinor, setTotalMinor] = useState<number>();
  const [pricingError, setPricingError] = useState("");
  const [priceAttempt, setPriceAttempt] = useState(0);
  const [paymentSource, setPaymentSource] = useState<PaymentSource>("PLATFORM_PAID");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [vegOnly, setVegOnly] = useState(false);
  const [customizing, setCustomizing] = useState<PublicMenuItem | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const cartRef = useRef<CartEntry[]>([]);

  function commitCart(next: CartEntry[]) {
    cartRef.current = next;
    setCart(next);
    setTotalMinor(undefined);
    setPricingError("");
    if (next.length === 0) setCartOpen(false);
  }

  useEffect(() => {
    let active = true;
    setMenuError("");
    void customerApi.menu().then(
      (result) => {
        if (active) setMenu(result);
      },
      () => {
        if (active) setMenuError("Couldn't load the menu. Check your connection and table QR session.");
      },
    );
    return () => {
      active = false;
    };
  }, [menuAttempt]);

  useEffect(() => {
    let active = true;
    setTotalMinor(undefined);
    setPricingError("");
    if (cart.length === 0) {
      return () => {
        active = false;
      };
    }
    const timer = window.setTimeout(() => {
      void customerApi.priceCart(cart.map((entry) => entry.line)).then(
        (result) => {
          if (active) setTotalMinor(result.subtotalMinor);
        },
        () => {
          if (active) setPricingError("Couldn't calculate the total. Remove unavailable items or retry.");
        },
      );
    }, 200);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [cart, priceAttempt]);

  function addItem(item: PublicMenuItem, line: CartLine) {
    const key = lineKey(line);
    const current = cartRef.current;
    const existing = current.find((entry) => entry.key === key);
    const totalQuantity = current.reduce((sum, entry) => sum + entry.line.quantity, 0);

    if (totalQuantity >= 100 || (existing && existing.line.quantity >= 20) || (!existing && current.length >= 50)) {
      setError("Cart limit reached: up to 20 of one item, 100 items total, and 50 different selections.");
      return;
    }

    const variantName = item.variants.find((variant) => variant.id === line.variantId)?.name;
    const optionNames = item.addOnGroups.flatMap((group) =>
      group.options.filter((option) => line.optionIds.includes(option.id)).map((option) => option.name),
    );
    const choices = [...(variantName ? [variantName] : []), ...optionNames];

    const next = existing
      ? current.map((entry) => (entry.key === key ? { ...entry, line: { ...entry.line, quantity: entry.line.quantity + 1 } } : entry))
      : [...current, { key, name: item.name, choices, line }];

    setError("");
    commitCart(next);
  }

  function changeQuantity(key: string, quantity: number) {
    const current = cartRef.current;
    const target = current.find((entry) => entry.key === key);
    if (!target) return;

    const totalWithoutTarget = current.reduce((sum, entry) => sum + entry.line.quantity, 0) - target.line.quantity;
    const safeQuantity = quantity <= 0 ? 0 : Math.min(Math.floor(quantity), 20, 100 - totalWithoutTarget);

    const next =
      safeQuantity === 0
        ? current.filter((entry) => entry.key !== key)
        : current.map((entry) => (entry.key === key ? { ...entry, line: { ...entry.line, quantity: safeQuantity } } : entry));
    setError("");
    commitCart(next);
  }

  async function placeOrder() {
    if (busy || cart.length === 0 || totalMinor === undefined || pricingError) return;
    setBusy(true);
    setError("");
    try {
      await customerApi.placeOrder(paymentSource, cart.map((entry) => entry.line), newIdempotencyKey());
      commitCart([]);
      navigate("/orders");
    } catch {
      setError("The order couldn’t be placed. Check item availability and try again.");
    } finally {
      setBusy(false);
    }
  }

  const categories = useMemo(() => {
    if (!menu) return [];
    const needle = query.trim().toLowerCase();
    return menu.categories
      .map((category) => ({
        ...category,
        items: category.items.filter(
          (item) =>
            (!vegOnly || item.diet === "VEG" || item.diet === "VEGAN") &&
            (needle === "" || item.name.toLowerCase().includes(needle) || (item.description ?? "").toLowerCase().includes(needle)),
        ),
      }))
      .filter((category) => category.items.length > 0);
  }, [menu, query, vegOnly]);

  const tabs = useMemo(() => categories.map((c) => ({ id: c.id, name: c.name })), [categories]);
  const cartCount = cart.reduce((sum, entry) => sum + entry.line.quantity, 0);
  const inCart = (itemId: string) => cart.filter((e) => e.line.itemId === itemId).reduce((sum, e) => sum + e.line.quantity, 0);

  if (!menu) {
    return (
      <main className="mx-auto max-w-2xl space-y-3 p-4">
        {menuError ? (
          <>
            <Alert tone="error">{menuError}</Alert>
            <Button variant="secondary" onClick={() => setMenuAttempt((value) => value + 1)}>Retry menu</Button>
          </>
        ) : (
          <p role="status" className="flex items-center gap-2 text-stone-600"><Spinner /> Loading menu…</p>
        )}
      </main>
    );
  }

  const linkStyle = "inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-brand-900 ring-1 ring-inset ring-brand-200 bg-white hover:bg-brand-50";

  return (
    <main className={cn("mx-auto max-w-2xl px-4", cartCount > 0 ? "pb-28" : "pb-10")}>
      <header className="sticky top-0 z-20 -mx-4 space-y-3 bg-paper/95 px-4 pt-4 pb-1 backdrop-blur">
        <div className="flex items-center justify-between gap-3">
          <h1 className="truncate text-2xl font-bold">{menu.hotelName}</h1>
          <div className="flex shrink-0 gap-2">
            <Link to="/orders" className={linkStyle}><ClipboardList className="size-4" aria-hidden /> Orders</Link>
            <Link to="/bill" className={linkStyle}><ReceiptText className="size-4" aria-hidden /> Bill</Link>
          </div>
        </div>

        <div className="flex gap-2">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Search the menu</span>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-stone-400" aria-hidden />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search dishes"
              className="min-h-11 w-full rounded-xl border-0 bg-white pr-3 pl-9 text-base ring-1 ring-stone-200 focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </label>
          <button
            type="button"
            aria-pressed={vegOnly}
            onClick={() => setVegOnly((v) => !v)}
            className={cn(
              "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-semibold ring-1 ring-inset transition",
              vegOnly ? "bg-green-50 text-green-900 ring-green-500" : "bg-white text-stone-700 ring-stone-200",
            )}
          >
            <span className="inline-flex size-4 items-center justify-center rounded-[3px] border-2 border-green-600" aria-hidden>
              <span className="size-2 rounded-full bg-green-600" />
            </span>
            Veg only
          </button>
        </div>

        <CategoryTabs tabs={tabs} />
      </header>

      {error && !cartOpen && !customizing && <Alert tone="error" className="mt-3">{error}</Alert>}

      {categories.map((category) => (
        <section key={category.id} id={`cat-${category.id}`} className="scroll-mt-44 pt-5">
          <h2 className="text-xl font-bold">{category.name}</h2>
          <div>
            {category.items.map((item) => (
              <MenuItemRow
                key={item.id}
                item={item}
                currency={menu.currency}
                inCart={inCart(item.id)}
                onAddSimple={() => addItem(item, simpleLine(item))}
                onRemoveSimple={() => changeQuantity(lineKey(simpleLine(item)), (cart.find((e) => e.key === lineKey(simpleLine(item)))?.line.quantity ?? 1) - 1)}
                onCustomize={() => setCustomizing(item)}
              />
            ))}
          </div>
        </section>
      ))}

      {categories.length === 0 && (
        <div className="py-16 text-center text-stone-600">
          <p className="font-medium">No dishes match.</p>
          <Button variant="ghost" className="mt-2" onClick={() => { setQuery(""); setVegOnly(false); }}>Clear search and filters</Button>
        </div>
      )}

      <CartBar count={cartCount} totalMinor={totalMinor} currency={menu.currency} onOpen={() => setCartOpen(true)} />

      {customizing && (
        <CustomizeSheet
          item={customizing}
          currency={menu.currency}
          onClose={() => setCustomizing(null)}
          onAdd={(line) => {
            addItem(customizing, line);
            setCustomizing(null);
          }}
        />
      )}

      {cartOpen && (
        <Sheet title="Your order" onClose={() => setCartOpen(false)}>
          <CartPanel
            entries={cart}
            totalMinor={totalMinor}
            pricingError={pricingError}
            currency={menu.currency}
            paymentSource={paymentSource}
            onPaymentSourceChange={setPaymentSource}
            onQuantityChange={changeQuantity}
            onRetryPrice={() => {
              setTotalMinor(undefined);
              setPricingError("");
              setPriceAttempt((value) => value + 1);
            }}
            onPlaceOrder={() => void placeOrder()}
            busy={busy}
            error={error}
          />
        </Sheet>
      )}
    </main>
  );
}
