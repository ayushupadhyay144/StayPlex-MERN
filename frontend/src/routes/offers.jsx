import { Link } from "@/lib/router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader } from "@/components/site/PageHeader";
import { formatDate, inr } from "@/lib/catalog";
import { couponsQuery } from "@/lib/queries";
export default OffersPage;
function OffersPage() {
    const { data } = useSuspenseQuery(couponsQuery);
    return (<>
      <PageHeader eyebrow="Offers" title="Coupon codes for your next booking">Enter a code on a hotel or homestay page before you send the booking request. Codes are checked when you book.</PageHeader>
      <div className="container-page py-10">
        {data.length === 0 ? (<EmptyState title="No offers are running right now">Check back soon.</EmptyState>) : (<ul className="grid gap-5 md:grid-cols-2">
            {data.map((c) => (<li key={c.id} className="rounded-2xl border border-dashed border-saffron bg-card p-6">
                <div className="flex items-start justify-between gap-4">
                  <h2 className="text-xl font-semibold">{c.description || c.code}</h2>
                  <Button variant="outline" size="sm" className="shrink-0 font-mono tracking-wider" onClick={() => void navigator.clipboard.writeText(c.code).then(() => toast.success(`${c.code} copied`))}>
                    {c.code}<Copy />
                  </Button>
                </div>
                <ul className="mt-4 space-y-1 text-sm text-muted-foreground">
                  <li>{c.discount_type === "percent" ? `${c.value}% off` : `${inr(c.value)} off`}{c.max_discount ? `, up to ${inr(c.max_discount)}` : ""}</li>
                  {c.min_amount > 0 && <li>Minimum booking of {inr(c.min_amount)}</li>}
                  {c.first_booking_only && <li>First booking only</li>}
                  <li>One use per account{c.expires_at ? ` · Ends ${formatDate(c.expires_at)}` : ""}</li>
                </ul>
              </li>))}
          </ul>)}
        <Button asChild className="mt-8 rounded-full"><Link to="/search" search={{ stay: "short" }}>Find a stay to book</Link></Button>
      </div>
    </>);
}
