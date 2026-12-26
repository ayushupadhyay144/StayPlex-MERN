import { ClientOnly } from "@/lib/router";
import { lazy, Suspense } from "react";
const MapView = lazy(() => import("./MapView"));
export function LazyMap(props) {
    const fallback = <div className={`animate-pulse rounded-2xl bg-muted ${props.className ?? "h-[32rem]"}`}/>;
    return (<ClientOnly fallback={fallback}>
      <Suspense fallback={fallback}>
        <MapView {...props}/>
      </Suspense>
    </ClientOnly>);
}
