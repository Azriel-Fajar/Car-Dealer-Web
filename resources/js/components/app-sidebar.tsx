import { Link, usePage } from '@inertiajs/react';
import {
    BarChart3,
    Bot,
    CalendarClock,
    CarFront,
    ExternalLink,
    Layers,
    LayoutGrid,
    Mail,
    Receipt,
    ShieldCheck,
    Store,
    Tags,
    UserRound,
    Users,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavFooter } from '@/components/nav-footer';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { navItemsFor } from '@/lib/dashboard-nav';
import type { DashboardNavItem } from '@/lib/dashboard-nav';
import { dashboard, home } from '@/routes';
import { index as aiAdvisorIndex } from '@/routes/dashboard/ai-advisor';
import { index as brandsIndex } from '@/routes/dashboard/brands';
import { index as carsIndex } from '@/routes/dashboard/cars';
import { index as categoriesIndex } from '@/routes/dashboard/categories';
import { index as customersIndex } from '@/routes/dashboard/customers';
import { index as inquiriesIndex } from '@/routes/dashboard/inquiries';
import { index as ordersIndex } from '@/routes/dashboard/orders';
import { index as paymentsIndex } from '@/routes/dashboard/payments';
import { index as reportsIndex } from '@/routes/dashboard/reports';
import { index as showroomsIndex } from '@/routes/dashboard/showrooms';
import { index as testDrivesIndex } from '@/routes/dashboard/test-drives';
import { index as usersIndex } from '@/routes/dashboard/users';
import type { NavItem } from '@/types';
import type { DashboardCounts } from '@/types/staff';
import { useAuthUser } from '@/hooks/use-auth-user';

const masterDataNavItems: DashboardNavItem[] = [
    {
        title: 'Mobil',
        href: carsIndex(),
        icon: CarFront,
        roles: ['admin'],
    },
    {
        title: 'Brand',
        href: brandsIndex(),
        icon: Tags,
        roles: ['admin'],
    },
    {
        title: 'Kategori',
        href: categoriesIndex(),
        icon: Layers,
        roles: ['admin'],
    },
    {
        title: 'Showroom',
        href: showroomsIndex(),
        icon: Store,
        roles: ['admin'],
    },
    {
        title: 'Pengguna',
        href: usersIndex(),
        icon: Users,
        roles: ['admin'],
    },
    {
        title: 'Laporan',
        href: reportsIndex(),
        icon: BarChart3,
        roles: ['admin'],
    },
    {
        title: 'AI Advisor',
        href: aiAdvisorIndex(),
        icon: Bot,
        roles: ['admin'],
    },
];

const footerNavItems: NavItem[] = [
    {
        title: 'Lihat Situs',
        href: home(),
        icon: ExternalLink,
    },
];

export function AppSidebar() {
    const role = useAuthUser()?.role ?? 'customer';
    const counts = usePage().props.dashboard as DashboardCounts | null;

    const operationsNavItems: DashboardNavItem[] = [
        {
            title: 'Ringkasan',
            href: dashboard(),
            icon: LayoutGrid,
            roles: ['admin', 'sales'],
        },
        {
            title: 'Verifikasi Pembayaran',
            href: paymentsIndex(),
            icon: ShieldCheck,
            roles: ['admin', 'sales'],
            badge: counts?.pending_payments,
        },
        {
            title: 'Pesanan',
            href: ordersIndex(),
            icon: Receipt,
            roles: ['admin', 'sales'],
        },
        {
            title: 'Test Drive',
            href: testDrivesIndex(),
            icon: CalendarClock,
            roles: ['admin', 'sales'],
            badge: counts?.requested_test_drives,
        },
        {
            title: 'Pesan Masuk',
            href: inquiriesIndex(),
            icon: Mail,
            roles: ['admin', 'sales'],
            badge: counts?.new_inquiries,
        },
        {
            title: 'Pelanggan',
            href: customersIndex(),
            icon: UserRound,
            roles: ['admin', 'sales'],
        },
    ];

    const navItems = navItemsFor(role, operationsNavItems);
    const masterDataItems = navItemsFor(role, masterDataNavItems);

    return (
        <Sidebar collapsible="icon" variant="inset" className="print:hidden">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={navItems} label="Operasional" />
                {masterDataItems.length > 0 && (
                    <NavMain items={masterDataItems} label="Admin" />
                )}
            </SidebarContent>

            <SidebarFooter>
                <NavFooter items={footerNavItems} className="mt-auto" />
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
