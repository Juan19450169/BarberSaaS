import type { Appointment } from '@/features/appointments/appointments.types';
import type { Client } from '@/features/clients/clients.types';
import type { BarberProfile, Employee } from '@/features/employees/employees.types';
import type { Service } from '@/features/services/services.types';
import type {
    BarberPerformanceRow,
    DailySeriesPoint,
    DashboardMetrics,
    RevenueSplitSlice,
    TopServiceRow,
    } from './dashboard.types';

    export interface MonthDateRange {
    fromIso: string;
    toIso: string;
    monthLabel: string;
    }

    export function getCurrentMonthRange(referenceDate: Date = new Date()): MonthDateRange {
    const year = referenceDate.getFullYear();
    const month = referenceDate.getMonth();

    const start = new Date(year, month, 1, 0, 0, 0, 0);
    const end = new Date(year, month + 1, 0, 23, 59, 59, 999);

    const monthLabel = referenceDate.toLocaleDateString('es-MX', {
        month: 'long',
        year: 'numeric',
    });

    return {
        fromIso: start.toISOString(),
        toIso: end.toISOString(),
        monthLabel: monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1),
    };
    }

    export function isSameLocalDay(isoDate: string, targetDate: Date = new Date()): boolean {
    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) {
        return false;
    }
    return (
        date.getFullYear() === targetDate.getFullYear() &&
        date.getMonth() === targetDate.getMonth() &&
        date.getDate() === targetDate.getDate()
    );
    }

    function toLocalDayKey(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
    }

    function formatShortDay(date: Date): string {
    return date.toLocaleDateString('es-MX', { day: '2-digit', month: 'short' });
    }

    interface BuildMetricsInput {
    appointments: readonly Appointment[];
    barbers: readonly BarberProfile[];
    employees: readonly Employee[];
    services: readonly Service[];
    clients: readonly Client[];
    now?: Date;
    }

    export function buildDashboardMetrics({
    appointments,
    barbers,
    employees,
    services,
    clients,
    now = new Date(),
    }: BuildMetricsInput): DashboardMetrics {
    const employeeNameById = new Map<string, string>();
    for (const emp of employees) {
        if (emp.fullName) {
        employeeNameById.set(emp.id, emp.fullName);
        }
    }

    const barberById = new Map<string, BarberProfile>();
    const barberNameById = new Map<string, string>();
    for (const barber of barbers) {
        barberById.set(barber.id, barber);
        barberNameById.set(
        barber.id,
        employeeNameById.get(barber.userId) ?? `Barbero #${barber.id.slice(0, 6)}`,
        );
    }

    const serviceById = new Map<string, Service>();
    for (const service of services) {
        serviceById.set(service.id, service);
    }

    let todayTotalCount = 0;
    let todayCompletedCount = 0;
    let todayPendingCount = 0;
    let todayRevenue = 0;

    let monthRevenue = 0;
    let monthCompletedCount = 0;
    let monthEstimatedCommission = 0;

    const todayAppointments: Appointment[] = [];

    const barberStats = new Map<
        string,
        { completedAppointments: number; revenue: number; estimatedCommission: number }
    >();

    const serviceStats = new Map<string, { count: number; revenue: number }>();

    const dailyStats = new Map<
        string,
        { date: Date; revenue: number; completedCount: number }
    >();

    for (const appt of appointments) {
        const price = Number(appt.totalPrice) || 0;
        const isToday = isSameLocalDay(appt.scheduledAt, now);

        if (isToday) {
        todayAppointments.push(appt);
        if (appt.status !== 'CANCELLED') {
            todayTotalCount += 1;
        }
        if (appt.status === 'COMPLETED') {
            todayCompletedCount += 1;
            todayRevenue += price;
        } else if (appt.status === 'PENDING' || appt.status === 'CONFIRMED') {
            todayPendingCount += 1;
        }
        }

        if (appt.status === 'COMPLETED') {
        monthCompletedCount += 1;
        monthRevenue += price;

        const barber = barberById.get(appt.barberProfileId);
        const rate = barber ? Number(barber.commissionRate) || 0 : 0;
        const commission = (price * rate) / 100;
        monthEstimatedCommission += commission;

        const prevBarber = barberStats.get(appt.barberProfileId) ?? {
            completedAppointments: 0,
            revenue: 0,
            estimatedCommission: 0,
        };
        barberStats.set(appt.barberProfileId, {
            completedAppointments: prevBarber.completedAppointments + 1,
            revenue: prevBarber.revenue + price,
            estimatedCommission: prevBarber.estimatedCommission + commission,
        });

        const prevService = serviceStats.get(appt.serviceId) ?? { count: 0, revenue: 0 };
        serviceStats.set(appt.serviceId, {
            count: prevService.count + 1,
            revenue: prevService.revenue + price,
        });

        const apptDate = new Date(appt.scheduledAt);
        if (!Number.isNaN(apptDate.getTime())) {
            const key = toLocalDayKey(apptDate);
            const prevDay = dailyStats.get(key) ?? {
            date: apptDate,
            revenue: 0,
            completedCount: 0,
            };
            dailyStats.set(key, {
            date: prevDay.date,
            revenue: prevDay.revenue + price,
            completedCount: prevDay.completedCount + 1,
            });
        }
        }
    }

    todayAppointments.sort(
        (a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
    );

    const barberPerformance: BarberPerformanceRow[] = Array.from(barberStats.entries())
        .map(([barberProfileId, stats]) => {
        const barber = barberById.get(barberProfileId);
        return {
            barberProfileId,
            barberName:
            barberNameById.get(barberProfileId) ?? `Barbero #${barberProfileId.slice(0, 6)}`,
            commissionRate: barber ? Number(barber.commissionRate) || 0 : 0,
            completedAppointments: stats.completedAppointments,
            revenue: stats.revenue,
            estimatedCommission: stats.estimatedCommission,
        };
        })
        .sort((a, b) => b.revenue - a.revenue);

    const topServices: TopServiceRow[] = Array.from(serviceStats.entries())
        .map(([serviceId, stats]) => {
        const svc = serviceById.get(serviceId);
        return {
            serviceId,
            serviceName: svc?.name ?? `Servicio #${serviceId.slice(0, 6)}`,
            price: svc ? Number(svc.price) || 0 : 0,
            durationMinutes: svc?.durationMinutes ?? 0,
            count: stats.count,
            revenue: stats.revenue,
            sharePercent:
            monthCompletedCount > 0 ? Math.round((stats.count / monthCompletedCount) * 100) : 0,
        };
        })
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

    const dailySeries: DailySeriesPoint[] = Array.from(dailyStats.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([dateKey, item]) => ({
        dateKey,
        label: formatShortDay(item.date),
        revenue: item.revenue,
        completedCount: item.completedCount,
        }));

    let peakDayLabel: string | null = null;
    let maxDayRevenue = -1;
    for (const point of dailySeries) {
        if (point.revenue > maxDayRevenue) {
        maxDayRevenue = point.revenue;
        peakDayLabel = point.label;
        }
    }

    const monthNetRevenue = Math.max(0, monthRevenue - monthEstimatedCommission);
    const averageTicket = monthCompletedCount > 0 ? monthRevenue / monthCompletedCount : 0;

    const revenueSplit: RevenueSplitSlice[] =
        monthRevenue > 0
        ? [
            { name: 'Ganancia neta', value: monthNetRevenue, color: '#059669' },
            { name: 'Comisiones', value: monthEstimatedCommission, color: '#D97706' },
            ]
        : [];

    const activeClientsCount = clients.filter((c) => c.status === 'ACTIVE').length;

    return {
        kpis: {
        todayTotalCount,
        todayCompletedCount,
        todayPendingCount,
        todayRevenue,
        monthRevenue,
        monthCompletedCount,
        monthEstimatedCommission,
        monthNetRevenue,
        averageTicket,
        activeClientsCount,
        },
        todayAppointments,
        barberPerformance,
        topServices,
        dailySeries,
        peakDayLabel,
        revenueSplit,
    };
    }