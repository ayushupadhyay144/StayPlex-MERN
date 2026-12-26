import { useSearch } from "@/lib/router";
import { Link } from "@/lib/router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/site/PageHeader";
import { SignInButtons } from "@/components/site/AuthControls";
import { api } from "@/lib/api";
import { useAppState, useUser } from "@/lib/app-state";
import { errorMessage } from "@/lib/catalog";
import { FAQS } from "@/lib/content";
export default HelpPage;
function HelpPage() {
    const { about } = useSearch();
    const { user } = useUser();
    const { lang } = useAppState();
    const qc = useQueryClient();
    const [category, setCategory] = useState(about ? "property" : "booking");
    const [priority, setPriority] = useState("normal");
    const [subject, setSubject] = useState(about ? `Report: ${about}` : "");
    const [message, setMessage] = useState("");
    const [busy, setBusy] = useState(false);
    const [sent, setSent] = useState(null);
    const submit = async (e) => {
        e.preventDefault();
        if (!user)
            return;
        setBusy(true);
        const { data, error } = await api("/me/tickets", "POST", { user_id: user.id, category, priority, subject: subject.trim(), message: message.trim() });
        setBusy(false);
        if (error)
            return void toast.error(errorMessage(error));
        setSent(data.ticket_code);
        setSubject("");
        setMessage("");
        await qc.invalidateQueries({ queryKey: ["my"] });
    };
    return (<>
      <PageHeader eyebrow="Help centre" title="How can we help?">Read the common questions, or open a ticket and follow the reply in your dashboard. StayPlex has no support phone line or email address yet, so tickets are the way to reach us.</PageHeader>
      <div className="container-page grid gap-12 py-12 lg:grid-cols-2">
        <section>
          <h2 className="text-2xl font-semibold">Frequently asked questions</h2>
          <Accordion type="single" collapsible className="mt-4">
            {FAQS.map((f) => (<AccordionItem key={f.q} value={f.q}>
                <AccordionTrigger className="text-left text-base">{f.q}</AccordionTrigger>
                <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
              </AccordionItem>))}
          </Accordion>
        </section>
        <section className="rounded-2xl border bg-card p-6 shadow-soft sm:p-8">
          <h2 className="text-2xl font-semibold">Open a support ticket</h2>
          {sent && (<p role="status" className="mt-4 rounded-xl bg-success/15 p-4 text-sm text-success">
              Ticket {sent} is open. <Link to="/dashboard" search={{ tab: "tickets" }} className="font-semibold underline">Track it in your dashboard</Link>.
            </p>)}
          {!user ? (<div className="mt-4 space-y-3 text-sm text-muted-foreground">
              <p>Sign in so we can show you the reply.</p>
              <SignInButtons locale={lang} callbackURL="/help" errorCallbackURL="/sign-in"/>
            </div>) : (<form onSubmit={submit} className="mt-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="t-cat">Topic</Label>
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger id="t-cat" className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {[["booking", "Booking"], ["payment", "Payment"], ["refund", "Refund"], ["property", "Property or listing"], ["account", "Account"], ["other", "Something else"]].map(([v, l]) => <SelectItem key={v} value={v ?? ""}>{l}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="t-pri">Priority</Label>
                  <Select value={priority} onValueChange={setPriority}>
                    <SelectTrigger id="t-pri" className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="low">Low</SelectItem><SelectItem value="normal">Normal</SelectItem><SelectItem value="high">High</SelectItem></SelectContent>
                  </Select>
                </div>
              </div>
              <div><Label htmlFor="t-sub">Subject</Label><Input id="t-sub" required minLength={4} maxLength={140} value={subject} onChange={(e) => setSubject(e.target.value)}/></div>
              <div><Label htmlFor="t-msg">What happened?</Label><Textarea id="t-msg" required minLength={10} maxLength={3000} rows={6} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Include your booking or application code if you have one."/></div>
              <Button type="submit" disabled={busy} className="rounded-full">{busy ? "Sending…" : "Send ticket"}</Button>
            </form>)}
        </section>
      </div>
    </>);
}
