import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';
import type { Showroom } from '@/types/catalog';

const TILES = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION =
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

const marker = L.divIcon({
    className: '',
    html: '<span style="display:block;width:18px;height:18px;border-radius:9999px;background:var(--color-ember, #ff5a1f);border:3px solid #fff;box-shadow:0 0 0 4px rgb(255 90 31 / 0.35)"></span>',
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    popupAnchor: [0, -12],
});

/** Popup built from DOM nodes so showroom text is never parsed as HTML. */
function popupContent(showroom: Showroom): HTMLElement {
    const root = document.createElement('div');
    const name = document.createElement('strong');
    const address = document.createElement('p');
    const phone = document.createElement('a');

    name.textContent = showroom.name;
    address.textContent = `${showroom.address}, ${showroom.city}`;
    address.style.margin = '4px 0';
    phone.textContent = showroom.phone;
    phone.href = `tel:${showroom.phone.replace(/[^\d+]/g, '')}`;
    root.append(name, address, phone);

    return root;
}

export default function ShowroomMap({
    showrooms,
    className,
}: {
    showrooms: Showroom[];
    className?: string;
}) {
    const container = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!container.current) {
            return;
        }

        const map = L.map(container.current, { scrollWheelZoom: false });

        L.tileLayer(TILES, { attribution: ATTRIBUTION, maxZoom: 19 }).addTo(
            map,
        );

        const points = showrooms.map((showroom) => {
            const point = L.latLng(showroom.lat, showroom.lng);

            L.marker(point, { icon: marker, title: showroom.name })
                .bindPopup(popupContent(showroom))
                .addTo(map);

            return point;
        });

        if (points.length > 0) {
            map.fitBounds(L.latLngBounds(points), {
                padding: [40, 40],
                maxZoom: 14,
            });
        } else {
            map.setView([-2.5, 118], 5);
        }

        return () => {
            map.remove();
        };
    }, [showrooms]);

    return (
        <div
            ref={container}
            role="region"
            aria-label="Peta lokasi showroom"
            className={className}
        />
    );
}
