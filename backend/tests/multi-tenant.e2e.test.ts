import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/config/prisma';

const SUPERADMIN_KEY = process.env.SUPERADMIN_REGISTRATION_KEY || 'test-superadmin-key-12345';
process.env.SUPERADMIN_REGISTRATION_KEY = SUPERADMIN_KEY;

const TS = Date.now();
const SA_EMAIL = `sa-${TS}@e2e-test.local`;
const PASSWORD = 'Password123!';

const TENANT_A = {
    name: `Barbería Alfa ${TS}`,
    slug: `barberia-alfa-${TS}`,
    ownerEmail: `owner-a-${TS}@e2e-test.local`,
    ownerName: 'Owner Alfa',
};

const TENANT_B = {
    name: `Barbería Beta ${TS}`,
    slug: `barberia-beta-${TS}`,
    ownerEmail: `owner-b-${TS}@e2e-test.local`,
    ownerName: 'Owner Beta',
};

let superAdminToken = '';
let tenantAId = '';
let tenantBId = '';
let tokenOwnerA = '';
let tokenOwnerB = '';
let serviceBId = '';

async function cleanupTestData() {
    const testTenants = await prisma.tenant.findMany({
        where: { slug: { in: [TENANT_A.slug, TENANT_B.slug] } },
        select: { id: true },
    });
    const tenantIds = testTenants.map((t) => t.id);

    if (tenantIds.length > 0) {
        await prisma.appointment.deleteMany({ where: { tenantId: { in: tenantIds } } });
        await prisma.barberProfile.deleteMany({ where: { tenantId: { in: tenantIds } } });
        await prisma.service.deleteMany({ where: { tenantId: { in: tenantIds } } });
        await prisma.user.deleteMany({ where: { tenantId: { in: tenantIds } } });
        await prisma.tenant.deleteMany({ where: { id: { in: tenantIds } } });
    }

    await prisma.superAdmin.deleteMany({ where: { email: SA_EMAIL } });
}

describe('Suite E2E Multi-Tenant BarberSaaS', () => {
    beforeAll(async () => {
        await cleanupTestData();
    });

    afterAll(async () => {
        await cleanupTestData();
        await prisma.$disconnect();
    });

    describe('1. SuperAdmin & Onboarding de Barberías', () => {
        it('rechaza registro de SuperAdmin sin llave válida', async () => {
            const res = await request(app)
                .post('/api/auth/superadmin/register')
                .set('x-superadmin-key', 'llave-incorrecta')
                .send({ name: 'Hacker', email: SA_EMAIL, password: PASSWORD });

            expect([401, 403]).toContain(res.status);
        });

        it('registra e inicia sesión como SuperAdmin', async () => {
            const regRes = await request(app)
                .post('/api/auth/superadmin/register')
                .set('x-superadmin-key', SUPERADMIN_KEY)
                .send({ name: 'Super Admin Test', email: SA_EMAIL, password: PASSWORD });

            expect(regRes.status).toBe(201);

            const loginRes = await request(app)
                .post('/api/auth/superadmin/login')
                .send({ email: SA_EMAIL, password: PASSWORD });

            expect(loginRes.status).toBe(200);
            expect(loginRes.body.token).toBeTruthy();
            superAdminToken = loginRes.body.token;
        });

        it('crea Barbería A y Barbería B, y rechaza slugs duplicados', async () => {
            const resA = await request(app)
                .post('/api/superadmin/tenants')
                .set('Authorization', `Bearer ${superAdminToken}`)
                .send({
                    tenantName: TENANT_A.name,
                    slug: TENANT_A.slug,
                    ownerEmail: TENANT_A.ownerEmail,
                    ownerPassword: PASSWORD,
                });

            expect(resA.status).toBe(201);
            tenantAId = resA.body.tenant?.id ?? resA.body.id;
            expect(tenantAId).toBeTruthy();

            const resB = await request(app)
                .post('/api/superadmin/tenants')
                .set('Authorization', `Bearer ${superAdminToken}`)
                .send({
                    tenantName: TENANT_B.name,
                    slug: TENANT_B.slug,
                    ownerEmail: TENANT_B.ownerEmail,
                    ownerPassword: PASSWORD,
                });

            expect(resB.status).toBe(201);
            tenantBId = resB.body.tenant?.id ?? resB.body.id;

            // Slug duplicado
            const dupRes = await request(app)
                .post('/api/superadmin/tenants')
                .set('Authorization', `Bearer ${superAdminToken}`)
                .send({
                    tenantName: 'Duplicada',
                    slug: TENANT_B.slug,
                    ownerEmail: `dup-${TS}@e2e-test.local`,
                    ownerPassword: PASSWORD,
                });

            expect(dupRes.status).toBe(409);
        });
    });

    describe('2. Login por Slug y Aislamiento Multi-Tenant', () => {
        it('permite iniciar sesión enviando el SLUG en x-tenant-id', async () => {
            const resA = await request(app)
                .post('/api/auth/login')
                .set('x-tenant-id', TENANT_A.slug)
                .send({ email: TENANT_A.ownerEmail, password: PASSWORD });

            expect(resA.status).toBe(200);
            tokenOwnerA = resA.body.accessToken;
            expect(tokenOwnerA).toBeTruthy();

            const resB = await request(app)
                .post('/api/auth/login')
                .set('x-tenant-id', TENANT_B.slug)
                .send({ email: TENANT_B.ownerEmail, password: PASSWORD });

            expect(resB.status).toBe(200);
            tokenOwnerB = resB.body.accessToken;
        });

        it('aísla servicios entre Barbería A y Barbería B', async () => {
            // Crear servicio en Barbería B
            const createRes = await request(app)
                .post('/api/services')
                .set('Authorization', `Bearer ${tokenOwnerB}`)
                .set('x-tenant-id', tenantBId)
                .send({
                    name: 'Corte Exclusivo Beta',
                    description: 'Servicio privado de Beta',
                    durationMin: 30,
                    price: 250,
                });

            expect(createRes.status).toBe(201);
            serviceBId = createRes.body.id ?? createRes.body.service?.id;
            expect(serviceBId).toBeTruthy();

            // Barbería A lista sus servicios -> debe ver 0
            const listARes = await request(app)
                .get('/api/services')
                .set('Authorization', `Bearer ${tokenOwnerA}`)
                .set('x-tenant-id', tenantAId);

            expect(listARes.status).toBe(200);
            const listA = Array.isArray(listARes.body) ? listARes.body : listARes.body.services ?? [];
            expect(listA).toHaveLength(0);
        });

        it('bloquea cruce de cabecera x-tenant-id con 403 TENANT_MISMATCH', async () => {
            const res = await request(app)
                .get('/api/services')
                .set('Authorization', `Bearer ${tokenOwnerA}`)
                .set('x-tenant-id', tenantBId);

            expect(res.status).toBe(403);
            expect(res.body.error?.code).toBe('TENANT_MISMATCH');
        });

        it('bloquea edición y borrado IDOR de un servicio de otra barbería', async () => {
            const patchRes = await request(app)
                .patch(`/api/services/${serviceBId}`)
                .set('Authorization', `Bearer ${tokenOwnerA}`)
                .set('x-tenant-id', tenantAId)
                .send({ name: 'Hackeado desde A', price: 1 });

            expect([403, 404]).toContain(patchRes.status);

            const delRes = await request(app)
                .delete(`/api/services/${serviceBId}`)
                .set('Authorization', `Bearer ${tokenOwnerA}`)
                .set('x-tenant-id', tenantAId);

            expect([403, 404]).toContain(delRes.status);
        });
    });

    describe('3. Ciclo de Vida del Tenant (SUSPENDED / INACTIVE) y RBAC', () => {
        it('impide que un OWNER entre a endpoints de SuperAdmin', async () => {
            const res = await request(app)
                .get('/api/superadmin/tenants')
                .set('Authorization', `Bearer ${tokenOwnerA}`);

            expect([401, 403]).toContain(res.status);
        });

        it('bloquea sesión activa y nuevos logins al suspender Barbería B', async () => {
            const suspendRes = await request(app)
                .patch(`/api/superadmin/tenants/${tenantBId}/status`)
                .set('Authorization', `Bearer ${superAdminToken}`)
                .send({ status: 'SUSPENDED' });

            expect(suspendRes.status).toBe(200);

            // Sesión existente debe ser expulsada con 403 TENANT_NOT_ACTIVE
            const activeReq = await request(app)
                .get('/api/services')
                .set('Authorization', `Bearer ${tokenOwnerB}`)
                .set('x-tenant-id', tenantBId);

            expect(activeReq.status).toBe(403);
            expect(activeReq.body.error?.code).toBe('TENANT_NOT_ACTIVE');

            // Nuevo login debe ser rechazado con 403 TENANT_NOT_ACTIVE
            const newLogin = await request(app)
                .post('/api/auth/login')
                .set('x-tenant-id', TENANT_B.slug)
                .send({ email: TENANT_B.ownerEmail, password: PASSWORD });

            expect(newLogin.status).toBe(403);
            expect(newLogin.body.error?.code).toBe('TENANT_NOT_ACTIVE');
        });

        it('restaura el acceso al reactivar Barbería B a ACTIVE', async () => {
            const activateRes = await request(app)
                .patch(`/api/superadmin/tenants/${tenantBId}/status`)
                .set('Authorization', `Bearer ${superAdminToken}`)
                .send({ status: 'ACTIVE' });

            expect(activateRes.status).toBe(200);

            const loginAgain = await request(app)
                .post('/api/auth/login')
                .set('x-tenant-id', TENANT_B.slug)
                .send({ email: TENANT_B.ownerEmail, password: PASSWORD });

            expect(loginAgain.status).toBe(200);
        });
    });
});