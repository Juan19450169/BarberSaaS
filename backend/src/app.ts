import express from 'express';
import dotenv from 'dotenv';
import { prisma } from './config/prisma';
import { authMiddleware, createAuthRouter } from './modules/auth';
import { createTenantRouter } from './modules/tenants';
import { createServiceRouter } from './modules/services';
import { createBarberRouter } from './modules/barbers';

dotenv.config();

const app = express();

// Middleware para procesar JSON en las peticiones
app.use(express.json());

// Endpoint de prueba de salud (Health Check)
app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok', message: 'BarberSaaS API online' });
});

// Rutas de Autenticación
app.use('/api/auth', createAuthRouter(prisma));
app.use('/api/tenants', createTenantRouter(prisma));
app.use('/api/services', createServiceRouter(prisma, authMiddleware));
app.use('/api/barbers', createBarberRouter({prisma, authMiddleware}));

// Inicio del servidor HTTP
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Servidor BarberSaaS ejecutándose en http://localhost:${PORT}`);
});

export default app;