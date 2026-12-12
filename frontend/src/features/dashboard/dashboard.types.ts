import type { Appointment } from '@/features/appointments/appointments.types';

export interface DashboardKpis {
    todayTotalCount: number;
    todayCompletedCount: number;
    todayPendingCount: number;
    todayRevenue: number;
    monthRevenue: number;
    monthCompletedCount: number;
    monthEstimatedCommission: number;
    monthNetRevenue: number;
    averageTicket: number;
    activeClientsCount: number;
    }

    export interface BarberPerformanceRow {
    barberProfileId: string;
    barberName: string;
    commissionRate: number;
    completedAppointments: number;
    revenue: number;
    estimatedCommission: number;
    }

    export interface TopServiceRow {
    serviceId: string;
    serviceName: string;
    price: number;
    durationMinutes: number;
    count: number;
    revenue: number;
    sharePercent: number;
    }

    export interface DailySeriesPoint {
    dateKey: string;
    label: string;
    revenue: number;
    completedCount: number;
    }

    export interface RevenueSplitSlice {
    name: string;
    value: number;
    color: string;
    }

    export interface DashboardMetrics {
    kpis: DashboardKpis;
    todayAppointments: Appointment[];
    barberPerformance: BarberPerformanceRow[];
    topServices: TopServiceRow[];
    dailySeries: DailySeriesPoint[];
    peakDayLabel: string | null;
    revenueSplit: RevenueSplitSlice[];
    }