import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { prisma } from './config/prisma';
import { authMiddleware, createAuthRouter } from './modules/auth';
import { createTenantRouter, createSuperAdminTenantRouter } from './modules/tenants';
import { createServiceRouter } from './modules/services';
import { createBarberRouter } from './modules/barbers';
import { createEmployeeRouter } from './modules/employees';
import { createAppointmentRouter } from './modules/appointments';
import { createClientRouter } from './modules/clients';

dotenv.config();

const app = express();

// Configuración de CORS
app.use(
    cors({
    origin: ['http://localhost:3000'], // URLs de tu frontend Next.js
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-tenant-id', 'x-superadmin-key'], // Obligatorio autorizar x-tenant-id
    credentials: true,
    })
);

// Middleware para procesar JSON en las peticiones
app.use(express.json());

// Endpoint de prueba de salud (Health Check)
app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok', message: 'BarberSaaS API online' });
});

// Rutas de Autenticación
app.use('/api/auth', createAuthRouter(prisma));
// Rutas de tenant y SuperAdmin tenant 
app.use('/api/tenants', createTenantRouter(prisma));

app.use('/api/clients', createClientRouter(prisma));

app.use('/api/superadmin/tenants', createSuperAdminTenantRouter(prisma));

app.use('/api/services', createServiceRouter(prisma, authMiddleware));

app.use('/api/barbers', createBarberRouter({prisma, authMiddleware}));

app.use('/api/appointments', createAppointmentRouter(prisma, authMiddleware));

app.use('/api/employees', createEmployeeRouter({ prisma, authMiddleware })); // <-- Alias para /api/employees



// Inicio del servidor HTTP
const PORT = process.env.PORT || 4000;

if (process.env.NODE_ENV !== 'test'){

app.listen(PORT, () => {
    console.log(`Servidor BarberSaaS ejecutándose en http://localhost:${PORT}`);
});
}
export default app;