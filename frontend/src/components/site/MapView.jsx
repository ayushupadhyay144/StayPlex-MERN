import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer } from "react-leaflet";
import { Link } from "@/lib/router";
import { inr } from "@/lib/catalog";
const pin = (label) => L.divIcon({
    className: "",
    html: `<span style="display:inline-block;transform:translate(-50%,-100%);white-space:nowrap;background:var(--primary);color:var(--primary-foreground);font:600 12px var(--font-sans);padding:4px 8px;border-radius:999px;box-shadow:var(--shadow-soft)">${label}</span>`,
    iconSize: [0, 0],
});
export default function MapView({ properties, className = "h-[32rem]" }) {
    const pts = properties.filter((p) => p.lat !== null && p.lng !== null);
    const first = pts[0];
    if (!first)
        return <p className="rounded-2xl border bg-card p-8 text-center text-sm text-muted-foreground">No map locations for these stays.</p>;
    const bounds = L.latLngBounds(pts.map((p) => [p.lat, p.lng])).pad(0.2);
    return (<div className={`isolate overflow-hidden rounded-2xl border ${className}`}>
      <MapContainer {...(pts.length > 1 ? { bounds } : { center: [first.lat, first.lng], zoom: 14 })} scrollWheelZoom={false} className="size-full">
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"/>
        {pts.map((p) => (<Marker key={p.id} position={[p.lat, p.lng]} icon={pin(inr(p.price))}>
            <Popup>
              <Link to="/property/$id" params={{ id: p.id }} className="font-semibold">{p.title}</Link>
              <br />
              {p.locality}, {p.city}
            </Popup>
          </Marker>))}
      </MapContainer>
    </div>);
}
