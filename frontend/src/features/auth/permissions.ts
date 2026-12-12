import type { StaffRole, UserRole } from '@/features/auth/auth.types';


export type StaffRoute = 
| '/dashboard'
| '/appointments'
| '/clients'
| '/services'
| '/employees';

export interface NavItem {
    label: string;
    href: StaffRoute;
}

const ROLE_ROUTES: Record<StaffRole, readonly StaffRoute[]> = {
    OWNER: ['/dashboard', '/appointments', '/clients', '/services', '/employees'],
    ADMIN: ['/dashboard', '/appointments', '/clients', '/services', '/employees'],
    RECEPTIONIST: ['/appointments', '/clients', '/services'],
    BARBER: ['/appointments']
}

const ROUTE_LABELS: Record<StaffRoute, string> = {
    '/dashboard': 'Dashboard',
    '/appointments': 'Citas',
    '/clients': 'Clientes',
    '/services': 'Servicios',
    '/employees': 'Empleados'
}

export const isStaffRole = (role: UserRole): role is StaffRole => role !== 'CUSTOMER';

export const isRouteMatch = (pathname: string, route: string): boolean =>
    pathname === route || pathname.startsWith(`${route}/`);

export const canAccess = (role: UserRole, pathname: string): boolean =>
    isStaffRole(role) && ROLE_ROUTES[role].some((route) => isRouteMatch(pathname, route));

export const defaultRouteFor = (role: StaffRole): StaffRoute =>
    role === 'OWNER' || role === 'ADMIN' ? '/dashboard' : '/appointments';

export const navItemsFor = (role: StaffRole): readonly NavItem[] =>
    ROLE_ROUTES[role].map((href) => ({ label: ROUTE_LABELS[href], href }));