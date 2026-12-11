import type { MenuItem } from "@qr/api";
import { Alert, Button, Card } from "@qr/ui";
import { ImageIcon, ImagePlus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { media, menu } from "../api";
import { describeError } from "../errors";
import { useHotel } from "../hotel/HotelContext";

/** One photo per item. Choose a file and it is sent, checked and attached in one go. */
export function PhotoCard({ item, onItem }: { item: MenuItem; onItem: (item: MenuItem) => void }) {
  const { hotel } = useHotel();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<"upload" | "remove">();
  const [error, setError] = useState<unknown>();
  const [confirmRemove, setConfirmRemove] = useState(false);

  async function choose(file: File | undefined) {
    if (!file) return;
    setBusy("upload");
    setError(undefined);
    try {
      const assetId = await media.uploadMenuImage(hotel.id, file);
      onItem(await menu.setImage(hotel.id, item.id, assetId));
    } catch (err) {
      setError(err);
    } finally {
      setBusy(undefined);
      if (input.current) input.current.value = ""; // so choosing the same file again still counts
    }
  }

  async function remove() {
    setBusy("remove");
    setError(undefined);
    try {
      onItem(await menu.clearImage(hotel.id, item.id));
      setConfirmRemove(false);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(undefined);
    }
  }

  return (
    <Card>
      <h2 className="mb-3 text-lg font-semibold">Photo</h2>
      {error !== undefined && <Alert tone="error" className="mb-3">{describeError(error)}</Alert>}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex aspect-[4/3] w-full max-w-xs items-center justify-center overflow-hidden rounded-lg bg-stone-100 ring-1 ring-stone-200">
          {item.imageUrl ? (
            <img src={item.imageUrl} alt={`Photo of ${item.name}`} className="size-full object-cover" />
          ) : (
            <span className="flex flex-col items-center gap-1 text-sm text-stone-500"><ImageIcon className="size-8" aria-hidden />No photo yet</span>
          )}
        </div>
        <div className="space-y-2">
          <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1}
            aria-label="Choose a photo file" onChange={(e) => void choose(e.target.files?.[0])} />
          <Button variant={item.imageUrl ? "secondary" : "primary"} disabled={busy !== undefined} onClick={() => input.current?.click()}>
            <ImagePlus className="mr-2 size-4" aria-hidden />
            {busy === "upload" ? "Uploading..." : item.imageUrl ? "Replace photo" : "Add a photo"}
          </Button>
          {item.imageUrl && !confirmRemove && (
            <div><Button variant="secondary" disabled={busy !== undefined} onClick={() => setConfirmRemove(true)}><Trash2 className="mr-2 size-4" aria-hidden />Remove photo</Button></div>
          )}
          {confirmRemove && (
            <div className="flex gap-2">
              <Button variant="danger" disabled={busy !== undefined} onClick={() => void remove()}>{busy === "remove" ? "Removing..." : "Yes, remove"}</Button>
              <Button variant="secondary" onClick={() => setConfirmRemove(false)}>Cancel</Button>
            </div>
          )}
          <p className="text-sm text-stone-500">JPG, PNG or WebP, up to 5 MB.</p>
        </div>
      </div>
    </Card>
  );
}
