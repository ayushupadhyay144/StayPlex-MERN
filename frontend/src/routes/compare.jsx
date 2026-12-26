import { Link } from "@/lib/router";
import { useQuery } from "@tanstack/react-query";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader, QueryError } from "@/components/site/PageHeader";
import { MAX_COMPARE, useAppState } from "@/lib/app-state";
import { AMENITIES, CATEGORY_LABELS, FURNISHING_LABELS, inr } from "@/lib/catalog";
import { propertiesByIdsQuery } from "@/lib/queries";
export default ComparePage;
function ComparePage() {
    const { compare, toggleCompare, clearCompare } = useAppState();
    const q = useQuery({ ...propertiesByIdsQuery(compare), enabled: compare.length > 0 });
    const items = compare.map((id) => (q.data ?? []).find((p) => p.id === id)).filter((p) => !!p);
    const rows = [
        ["Type", (p) => CATEGORY_LABELS[p.category] ?? p.category],
        ["Price", (p) => `${inr(p.price)} ${p.stay_type === "short" ? "per night" : "per month"}`],
        ["Security deposit", (p) => (p.stay_type === "long" ? inr(p.security_deposit) : "Not applicable")],
        ["Maintenance", (p) => (p.stay_type === "long" ? (p.maintenance ? `${inr(p.maintenance)} per month` : "Included") : "Not applicable")],
        ["Location", (p) => `${p.locality}, ${p.city}`],
        ["Verified", (p) => (p.is_verified ? "Yes" : "No")],
        [`Rooms / vacancies`, (p) => String(p.total_units)],
        ["Furnishing", (p) => FURNISHING_LABELS[p.furnishing] ?? p.furnishing],
        ["Rating", () => "No reviews yet"],
        ...AMENITIES.map((a) => [a.label, (p) => (p.amenities.includes(a.key) ? "Yes" : "—")]),
    ];
    return (<>
      <PageHeader eyebrow="Compare" title="Side-by-side comparison">Add up to {MAX_COMPARE} stays with the Compare button on any listing.</PageHeader>
      <div className="container-page py-10">
        {compare.length === 0 ? (<EmptyState title="No stays to compare yet"><Button asChild className="rounded-full"><Link to="/search">Browse stays</Link></Button></EmptyState>) : q.error ? (<QueryError error={q.error}/>) : q.isLoading ? (<div className="h-64 animate-pulse rounded-2xl bg-muted"/>) : (<>
            <div className="overflow-x-auto rounded-2xl border bg-card">
              <table className="w-full min-w-[40rem] text-sm">
                <thead>
                  <tr>
                    <th scope="col" className="w-40 p-4 text-left align-bottom text-muted-foreground">Stay</th>
                    {items.map((p) => (<th key={p.id} scope="col" className="p-4 text-left align-top">
                        {p.images[0] && <img src={p.images[0]} alt="" loading="lazy" className="mb-3 aspect-[3/2] w-full max-w-56 rounded-xl object-cover"/>}
                        <Link to="/property/$id" params={{ id: p.id }} className="font-display text-base font-semibold hover:underline">{p.title}</Link>
                        <button type="button" onClick={() => toggleCompare(p.id)} className="mt-1 flex items-center gap-1 text-xs font-normal text-muted-foreground hover:text-destructive"><X className="size-3"/>Remove</button>
                      </th>))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map(([label, fn]) => (<tr key={label} className="border-t">
                      <th scope="row" className="p-4 text-left font-medium text-muted-foreground">{label}</th>
                      {items.map((p) => <td key={p.id} className="p-4">{fn(p)}</td>)}
                    </tr>))}
                </tbody>
              </table>
            </div>
            <Button variant="ghost" className="mt-4" onClick={clearCompare}>Clear comparison</Button>
          </>)}
      </div>
    </>);
}
