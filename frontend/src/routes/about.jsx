import { Link } from "@/lib/router";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/site/PageHeader";
export default function AboutPage() {
  return (<>
    <PageHeader eyebrow="About" title="One place for every kind of stay in India">Find Your Stay. Anywhere in India.</PageHeader>
    <div className="container-page max-w-3xl space-y-6 py-12 leading-relaxed text-muted-foreground">
      <p>Looking for a place to stay in India usually means one app for hotels, another for PGs, and a round of phone calls for a flat. StayPlex puts short stays and long-term rentals side by side, with the same search, the same account and prices shown before you commit.</p>
      <p>Hotels, resorts, homestays, guest houses, villas and service apartments are booked by the night. PGs, rooms, flats, hostels and independent houses are rented by the month, with the deposit and maintenance shown on every listing.</p>
      <p>
        StayPlex connects travellers, students and working
        professionals with accommodation providers across India.
        Online payments and customer reviews are not yet available.
      </p>
      <h2 className="pt-4 text-2xl font-semibold text-foreground">Founder and developer</h2>
      <p>StayPlex was founded and built by <strong className="text-foreground">Ayush Upadhyay</strong> in India.</p>
      <div className="flex flex-wrap gap-3 pt-2">
        <Button asChild className="rounded-full"><Link to="/search">Browse stays</Link></Button>
        <Button asChild variant="outline" className="rounded-full"><Link to="/list-your-property">List your property</Link></Button>
      </div>
    </div>
  </>);
}
