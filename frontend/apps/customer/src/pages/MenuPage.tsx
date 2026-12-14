import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@qr/ui";
import { customerApi } from "../api/customerApi";
import type {
  CartLine,
  PaymentSource,
  PublicMenu,
  PublicMenuItem,
} from "../api/customerApi";
import { CartPanel, type CartEntry } from "../components/CartPanel";
import { MenuItemCard } from "../components/MenuItemCard";
import { newIdempotencyKey } from "@qr/api";

const lineKey = (line: CartLine) =>
  `${line.itemId}|${line.variantId ?? ""}|${[...line.optionIds].sort().join(",")}`;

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
    const cartRef = useRef<CartEntry[]>([]);

    function commitCart(next: CartEntry[])  {
        cartRef.current = next;
        setCart(next);
        setTotalMinor(undefined);
        setPricingError("");
    }

  useEffect(() => {
      let active = true;
      setMenuError("");
      void customerApi.menu().then(
          (result) => {
              if (active) setMenu(result);
          },
          () => {
              if (active) {
                  setMenuError("Couldn't  load the menu. Check your connection and table QR session.");
              }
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

      if (
          totalQuantity >= 100 ||
          (existing && existing.line.quantity >= 20) ||
              (!existing && current.length >= 50))
          {
          setError("Cart limit reached: up to 20 of one item, 100 items total, and 50 different selections.");
          return;
      }
      
    const variantName = item.variants.find((variant) => variant.id === line.variantId)?.name;
    const optionNames = item.addOnGroups.flatMap((group) =>
      group.options
        .filter((option) => line.optionIds.includes(option.id))
        .map((option) => option.name),
    );
    const choices = [...(variantName ? [variantName] : []), ...optionNames];

      const next = existing ? current.map((entry) => entry.key === key ? { ...entry, line: { ...entry.line, quantity: entry.line.quantity + 1 } } : entry,) : [...current, { key, name: item.name, choices, line }];

      setError("");
      commitCart(next);
  }

  function changeQuantity(key: string, quantity: number) {
      const current = cartRef.current;
      const target = current.find((entry) => entry.key === key);
      if (!target) return;

      const totalWithoutTarget = current.reduce((sum, entry) => sum + entry.line.quantity, 0) - target.line.quantity;
      const safeQuantity = quantity <= 0 ? 0 : Math.min(Math.floor(quantity), 20, 100 - totalWithoutTarget);

      const next = safeQuantity === 0 ? current.filter((entry) => entry.key !== key) : current.map((entry) => entry.key === key ? { ...entry, line: { ...entry.line, quantity: safeQuantity } } : entry,);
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

  if (!menu) {
      return (
          <main>
              <p role={menuError ? "alert" : undefined}>{menuError || "Loading menu..."}</p>
              {menuError && (
                  <Button variant="secondary" onClick={() => setMenuAttempt((value) => value + 1)}>Retry menu</Button>
              )}
          </main>
      );
  }

  return (
    <main className="mx-auto max-w-3xl space-y-5 p-4">
      <header>
        <h1 className="text-2xl font-bold">{menu.hotelName}</h1>
        <Link className="text-sm underline" to="/orders">View order status</Link>
      </header>

      {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{error}</p>}

      {menu.categories.map((category) => (
        <section key={category.id} className="space-y-3">
          <h2 className="text-xl font-semibold">{category.name}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {category.items.map((item) => (
              <MenuItemCard
                key={item.id}
                    item={item}
                    currency={menu.currency}
                onAdd={(line) => addItem(item, line)}
              />
            ))}
          </div>
        </section>
      ))}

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
      />
      <Button variant="secondary" onClick={() => navigate("/orders")}>
        Order status
      </Button>
    </main>
  );
}