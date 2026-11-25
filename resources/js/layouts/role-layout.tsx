import AccountLayout from '@/layouts/account-layout';
import DashboardLayout from '@/layouts/dashboard-layout';
import { isStaff } from '@/lib/roles';
import type { BreadcrumbItem } from '@/types';
import { useAuthUser } from '@/hooks/use-auth-user';

export default function RoleLayout(props: {
    breadcrumbs?: BreadcrumbItem[];
    children: React.ReactNode;
}) {
    const user = useAuthUser();

    return user && isStaff(user.role) ? (
        <DashboardLayout {...props} />
    ) : (
        <AccountLayout {...props} />
    );
}
