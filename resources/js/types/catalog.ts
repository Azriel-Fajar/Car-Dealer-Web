export type Option = { value: string; label: string };

export type PriceMeter = 'great' | 'fair';

export type CarCard = {
    id: number;
    slug: string;
    name: string;
    year: number;
    brand: { name: string; slug: string };
    category: { name: string; slug: string };
    badge: Option | null;
    status: 'published' | 'sold_out';
    cover_url: string | null;
    mileage_km: number;
    transmission: Option;
    fuel_type: Option;
    accel_0_100: string | null;
    power_hp: number;
    engine: string;
    range_km: number | null;
    base_price: number;
    monthly_installment: number;
    price_meter: PriceMeter | null;
    showroom_city: string | null;
};

export type CarDetail = CarCard & {
    description: string | null;
    torque_nm: number;
    top_speed: number;
    seats: number;
    condition: Option;
    stock: number;
    images: { id: number; url: string }[];
    colors: {
        id: number;
        name: string;
        hex: string;
        image_url: string | null;
        price_delta: number;
    }[];
    hotspots: { x: number; y: number; title: string; description: string }[];
    showroom: {
        name: string;
        city: string;
        address: string;
        phone: string;
    } | null;
};

export type CarColor = CarDetail['colors'][number];

export type ConfiguratorOption = {
    id: number;
    name: string;
    description: string | null;
    price: number;
    image_url: string | null;
};

export type ConfiguratorOptionGroups = {
    wheels: ConfiguratorOption[];
    interior: ConfiguratorOption[];
    package: ConfiguratorOption[];
};

export type CatalogSort = 'latest' | 'price_asc' | 'price_desc' | 'year_desc';

export type CatalogFilters = {
    q: string | null;
    brand: string[];
    category: string[];
    fuel: string | null;
    transmission: string | null;
    price_min: number | null;
    price_max: number | null;
    sort: CatalogSort;
    view: 'grid' | 'list';
};

export type FacetCount = { name: string; slug: string; count: number };

export type CatalogFacets = {
    brands: FacetCount[];
    categories: FacetCount[];
    fuel_types: Option[];
    transmissions: Option[];
    price_bounds: { min: number; max: number };
};

export type Showroom = {
    id: number;
    name: string;
    city: string;
    address: string;
    phone: string;
    lat: number;
    lng: number;
};

export type BrandSummary = {
    name: string;
    slug: string;
    logo_url: string | null;
};

export type HomeStats = { cars: number; brands: number; showrooms: number };
