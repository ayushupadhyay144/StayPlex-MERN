import { Link } from "@/lib/router";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader, QueryError } from "@/components/site/PageHeader";
import { CardSkeleton, PropertyCard } from "@/components/site/PropertyCard";
import { SignInButtons } from "@/components/site/AuthControls";
import { useAppState, useUser, useWishlist } from "@/lib/app-state";
import { propertiesByIdsQuery } from "@/lib/queries";
export default WishlistPage;
function WishlistPage() {
    const { user, isPending } = useUser();
    const { lang } = useAppState();
    const { ids, isLoading, error } = useWishlist();
    const props = useQuery({ ...propertiesByIdsQuery(ids), enabled: !!user && ids.length > 0 });
    return (<>
      <PageHeader eyebrow="Wishlist" title="Stays you saved"/>
      <div className="container-page py-10">
        {isPending ? null : !user ? (<EmptyState title="Sign in to keep a wishlist">Saved stays are stored with your account.<SignInButtons locale={lang} callbackURL="/wishlist" errorCallbackURL="/sign-in"/></EmptyState>) : error || props.error ? (<QueryError error={error ?? props.error}/>) : isLoading || props.isLoading ? (<div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <CardSkeleton key={i}/>)}</div>) : ids.length === 0 ? (<EmptyState title="Nothing saved yet">Tap the heart on any stay to save it here.<Button asChild className="rounded-full"><Link to="/search">Browse stays</Link></Button></EmptyState>) : (<div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{(props.data ?? []).map((p) => <PropertyCard key={p.id} property={p}/>)}</div>)}
      </div>
    </>);
}
