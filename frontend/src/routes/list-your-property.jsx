import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ClipboardCheck, LayoutDashboard, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader, QueryError, StatusBadge } from "@/components/site/PageHeader";
import { SignInButtons } from "@/components/site/AuthControls";
import { api } from "@/lib/api";
import { useAppState, useRoles, useUser } from "@/lib/app-state";
import { errorMessage, toIndianE164 } from "@/lib/catalog";
export default ListPage;
function ListPage() {
    const { user, isPending } = useUser();
    const { isOwner } = useRoles();
    const { lang } = useAppState();
    const qc = useQueryClient();
    const app = useQuery({
        queryKey: ["my", "owner-application", user?.id],
        enabled: !!user,
        queryFn: async () => {
            const { data, error } = await api("/me/owner-application");
            if (error)
                throw new Error(error.message);
            return data;
        },
    });
    const [form, setForm] = useState({ name: "", phone: "", city: "", kind: "", details: "" });
    const [busy, setBusy] = useState(false);
    const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
    const submit = async (e) => {
        e.preventDefault();
        if (!user)
            return;
        const phone = toIndianE164(form.phone);
        if (!phone)
            return void toast.error("Enter a valid 10-digit Indian mobile number");
        setBusy(true);
        const { error } = await api("/me/owner-application", "POST", { user_id: user.id, full_name: form.name.trim(), phone, city: form.city.trim(), property_kind: form.kind.trim(), ownership_details: form.details.trim() });
        setBusy(false);
        if (error)
            return void toast.error(errorMessage(error));
        toast.success("Application sent for review");
        await qc.invalidateQueries({ queryKey: ["my", "owner-application"] });
    };
    return (<>
      <PageHeader eyebrow="For property owners" title="List your hotel, PG, room or flat on StayPlex">Use the account you already have. Owner access is granted after an administrator reviews your application.</PageHeader>
      <div className="container-page grid gap-12 py-12 lg:grid-cols-[minmax(0,1fr)_28rem]">
        <ol className="space-y-8">
          {[
            { icon: UserCheck, h: "Apply as an owner", p: "Tell us who you are and what you own. An administrator reviews every application." },
            { icon: ClipboardCheck, h: "Add your property", p: "Once approved, add photos, location, prices, amenities and rules. Each listing is reviewed before it goes live." },
            { icon: LayoutDashboard, h: "Manage requests", p: "View booking requests and review rental applications from your owner dashboard." },
        ].map(({ icon: Icon, h, p }, i) => (<li key={h} className="flex gap-4">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground"><Icon className="size-5"/></span>
              <div><h2 className="text-lg font-semibold">{i + 1}. {h}</h2><p className="mt-1 text-muted-foreground">{p}</p></div>
            </li>))}
        </ol>
        <section className="rounded-2xl border bg-card p-6 shadow-soft sm:p-8">
          <h2 className="text-xl font-semibold">Owner application</h2>
          {isPending ? null : !user ? (<div className="mt-4 space-y-3 text-sm text-muted-foreground"><p>Sign in or create an account to apply.</p><SignInButtons locale={lang} callbackURL="/list-your-property" errorCallbackURL="/sign-in"/></div>) : isOwner ? (<p className="mt-4 text-sm text-muted-foreground">You are an approved owner. <a className="text-primary underline" href="/owner">Open owner dashboard</a>.</p>) : app.error ? (<div className="mt-4"><QueryError error={app.error}/></div>) : app.isLoading ? (<div className="mt-4 h-40 animate-pulse rounded-xl bg-muted"/>) : app.data ? (<div className="mt-4 space-y-3 text-sm">
              <p className="flex items-center gap-2">Status: <StatusBadge status={app.data.status}/></p>
              <p className="text-muted-foreground">{app.data.status === "pending" ? "Your application is waiting for an administrator." : app.data.status === "rejected" ? "Your application was not approved." : "Approved."}</p>
              {app.data.admin_note && <p className="rounded-xl bg-secondary p-3">Note from StayPlex: {app.data.admin_note}</p>}
            </div>) : (<form onSubmit={submit} className="mt-5 space-y-4">
              <div><Label htmlFor="o-name">Full name</Label><Input id="o-name" required minLength={2} maxLength={80} value={form.name} onChange={set("name")} autoComplete="name"/></div>
              <div><Label htmlFor="o-phone">Mobile number (+91)</Label><Input id="o-phone" required inputMode="tel" value={form.phone} onChange={set("phone")} autoComplete="tel"/></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label htmlFor="o-city">City</Label><Input id="o-city" required maxLength={60} value={form.city} onChange={set("city")}/></div>
                <div><Label htmlFor="o-kind">Type of property</Label><Input id="o-kind" required maxLength={60} placeholder="Hotel, PG, flat…" value={form.kind} onChange={set("kind")}/></div>
              </div>
              <div><Label htmlFor="o-det">Ownership details</Label><Textarea id="o-det" required minLength={20} maxLength={1500} rows={4} value={form.details} onChange={set("details")} placeholder="Describe the property and how you own or manage it. Do not paste ID or document numbers here."/></div>
              <Button type="submit" disabled={busy} className="rounded-full">{busy ? "Sending…" : "Submit application"}</Button>
            </form>)}
        </section>
      </div>
    </>);
}
