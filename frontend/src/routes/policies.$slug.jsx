import { useParams } from "@/lib/router";
import { PageHeader } from "@/components/site/PageHeader";
import { POLICIES } from "@/lib/content";
export default PolicyPage;
function PolicyPage() {
    const { slug } = useParams();
    const policy = POLICIES[slug];
    if (!policy)
        return <div className="container-page py-20">Policy not found.</div>;
    return (<>
      <PageHeader eyebrow="Policies" title={policy.title}/>
      <div className="container-page max-w-3xl py-10">
        <p role="note" className="rounded-xl border border-saffron bg-saffron/15 p-4 text-sm">This is a draft policy. It has not been reviewed by a lawyer and should be before StayPlex is used commercially.</p>
        {policy.sections.map((s) => (<section key={s.h} className="mt-8">
            <h2 className="text-xl font-semibold">{s.h}</h2>
            <p className="mt-2 leading-relaxed text-muted-foreground">{s.p}</p>
          </section>))}
      </div>
    </>);
}
