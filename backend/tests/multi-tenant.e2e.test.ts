import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { prisma } from '../src/config/prisma';
import { BcryptPasswordHasher } from '../src/modules/auth/infrastructure/BcryptPasswordHasher';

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

let barberBProfileId = '';
let tokenBarberB = '';
let customerB1Id = '';
let tokenCustomerB1 = '';
let tokenCustomerB2 = '';
let appointmentB1Id = '';

async function cleanupTestData() {
    const testTenants = await prisma.tenant.findMany({
        where: { slug: { in: [TENANT_A.slug, TENANT_B.slug] } },
        select: { id: true },
    });
    const tenantIds = testTenants.map((t) => t.id);

    if (tenantIds.length > 0) {
        // Orden estricto por onDelete: Restrict en Appointment y BarberProfile
        await prisma.appointment.deleteMany({ where: { tenantId: { in: tenantIds } } });
        await prisma.schedule.deleteMany({
            where: { barberProfile: { tenantId: { in: tenantIds } } },
        });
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

            const activeReq = await request(app)
                .get('/api/services')
                .set('Authorization', `Bearer ${tokenOwnerB}`)
                .set('x-tenant-id', tenantBId);

            expect(activeReq.status).toBe(403);
            expect(activeReq.body.error?.code).toBe('TENANT_NOT_ACTIVE');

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
            tokenOwnerB = loginAgain.body.accessToken;
        });
    });

    describe('4. Citas, Traslapes de Horario (Overbooking) y Roles (BARBER / CUSTOMER)', () => {
        it('prepara barbero con horario y clientes en Barbería B e inicia sus sesiones', async () => {
            const passwordHasher = new BcryptPasswordHasher();
            const passwordHash = await passwordHasher.hash(PASSWORD);

            const barberEmail = `barber-b-${TS}@e2e-test.local`;
            const customer1Email = `cust1-b-${TS}@e2e-test.local`;
            const customer2Email = `cust2-b-${TS}@e2e-test.local`;

            const barberUser = await prisma.user.create({
                data: {
                    tenantId: tenantBId,
                    fullName: 'Barbero Beta Uno',
                    email: barberEmail,
                    passwordHash,
                    role: 'BARBER',
                    status: 'ACTIVE',
                    barberProfile: {
                        create: {
                            tenantId: tenantBId,
                            commissionRate: 50,
                            specialties: ['Fade', 'Barba'],
                            isActive: true,
                        },
                    },
                },
                include: { barberProfile: true },
            });

            barberBProfileId = barberUser.barberProfile!.id;

            // Configurar horario de lunes a domingo (0..6) vía endpoint HTTP
            const schedules = Array.from({ length: 7 }, (_, dayOfWeek) => ({
                dayOfWeek,
                startTime: '08:00',
                endTime: '20:00',
                isWorking: true,
            }));

            const schedRes = await request(app)
                .put(`/api/barbers/${barberBProfileId}/schedules`)
                .set('Authorization', `Bearer ${tokenOwnerB}`)
                .set('x-tenant-id', tenantBId)
                .send({ schedules });

            expect(schedRes.status).toBe(200);

            const customer1 = await prisma.user.create({
                data: {
                    tenantId: tenantBId,
                    fullName: 'Cliente Uno Beta',
                    email: customer1Email,
                    passwordHash,
                    role: 'CUSTOMER',
                    status: 'ACTIVE',
                },
            });
            customerB1Id = customer1.id;

            await prisma.user.create({
                data: {
                    tenantId: tenantBId,
                    fullName: 'Cliente Dos Beta',
                    email: customer2Email,
                    passwordHash,
                    role: 'CUSTOMER',
                    status: 'ACTIVE',
                },
            });

            const loginBarber = await request(app)
                .post('/api/auth/login')
                .set('x-tenant-id', TENANT_B.slug)
                .send({ email: barberEmail, password: PASSWORD });
            expect(loginBarber.status).toBe(200);
            tokenBarberB = loginBarber.body.accessToken;

            const loginCust1 = await request(app)
                .post('/api/auth/login')
                .set('x-tenant-id', TENANT_B.slug)
                .send({ email: customer1Email, password: PASSWORD });
            expect(loginCust1.status).toBe(200);
            tokenCustomerB1 = loginCust1.body.accessToken;

            const loginCust2 = await request(app)
                .post('/api/auth/login')
                .set('x-tenant-id', TENANT_B.slug)
                .send({ email: customer2Email, password: PASSWORD });
            expect(loginCust2.status).toBe(200);
            tokenCustomerB2 = loginCust2.body.accessToken;
        });

        it('permite agendar cita como CUSTOMER y bloquea traslape de horario con 409 OVERBOOKING', async () => {
            // Mañana a las 11:00 hora local (dentro del turno 08:00-20:00)
            const slotStart = new Date();
            slotStart.setDate(slotStart.getDate() + 1);
            slotStart.setHours(11, 0, 0, 0);

            const createRes = await request(app)
                .post('/api/appointments')
                .set('Authorization', `Bearer ${tokenCustomerB1}`)
                .set('x-tenant-id', tenantBId)
                .send({
                    barberProfileId: barberBProfileId,
                    serviceId: serviceBId,
                    scheduledAt: slotStart.toISOString(),
                    notes: 'Degradado medio',
                });

            expect(createRes.status).toBe(201);
            expect(createRes.body.clientId).toBe(customerB1Id);
            expect(createRes.body.status).toBe('PENDING');
            appointmentB1Id = createRes.body.id;

            // Cliente 2 intenta reservar 15 minutos después con el mismo barbero (el servicio dura 30 min -> colisión)
            const overlapStart = new Date(slotStart.getTime() + 15 * 60 * 1000);
            const overlapRes = await request(app)
                .post('/api/appointments')
                .set('Authorization', `Bearer ${tokenCustomerB2}`)
                .set('x-tenant-id', tenantBId)
                .send({
                    barberProfileId: barberBProfileId,
                    serviceId: serviceBId,
                    scheduledAt: overlapStart.toISOString(),
                });

            expect(overlapRes.status).toBe(409);
            expect(overlapRes.body.error?.code).toBe('OVERBOOKING');
        });

        it('aísla citas entre Barbería A y Barbería B y entre distintos clientes', async () => {
            // Barbería A consulta sus citas -> debe recibir arreglo vacío
            const listOwnerA = await request(app)
                .get('/api/appointments')
                .set('Authorization', `Bearer ${tokenOwnerA}`)
                .set('x-tenant-id', tenantAId);

            expect(listOwnerA.status).toBe(200);
            expect(listOwnerA.body).toHaveLength(0);

            // Barbería A intenta cancelar una cita perteneciente a Barbería B
            const cancelFromA = await request(app)
                .patch(`/api/appointments/${appointmentB1Id}/cancel`)
                .set('Authorization', `Bearer ${tokenOwnerA}`)
                .set('x-tenant-id', tenantAId);

            expect([403, 404]).toContain(cancelFromA.status);

            // Cliente 2 de Barbería B lista sus citas -> no debe ver la cita de Cliente 1
            const listCust2 = await request(app)
                .get('/api/appointments')
                .set('Authorization', `Bearer ${tokenCustomerB2}`)
                .set('x-tenant-id', tenantBId);

            expect(listCust2.status).toBe(200);
            expect(listCust2.body).toHaveLength(0);

            // Cliente 2 intenta cancelar la cita de Cliente 1 -> 403 APPOINTMENT_FORBIDDEN
            const cancelByOtherCustomer = await request(app)
                .patch(`/api/appointments/${appointmentB1Id}/cancel`)
                .set('Authorization', `Bearer ${tokenCustomerB2}`)
                .set('x-tenant-id', tenantBId);

            expect(cancelByOtherCustomer.status).toBe(403);
        });

        it('aplica permisos RBAC: bloquea acciones administrativas a CUSTOMER/BARBER y permite al BARBER completar la cita', async () => {
            // CUSTOMER no puede crear servicios
            const custCreateService = await request(app)
                .post('/api/services')
                .set('Authorization', `Bearer ${tokenCustomerB1}`)
                .set('x-tenant-id', tenantBId)
                .send({ name: 'Servicio Ilegal', durationMin: 20, price: 100 });

            expect(custCreateService.status).toBe(403);

            // BARBER no puede crear servicios ni cancelar citas
            const barberCreateService = await request(app)
                .post('/api/services')
                .set('Authorization', `Bearer ${tokenBarberB}`)
                .set('x-tenant-id', tenantBId)
                .send({ name: 'Servicio Barbero', durationMin: 20, price: 100 });

            expect(barberCreateService.status).toBe(403);

            const barberCancelAppt = await request(app)
                .patch(`/api/appointments/${appointmentB1Id}/cancel`)
                .set('Authorization', `Bearer ${tokenBarberB}`)
                .set('x-tenant-id', tenantBId);

            expect(barberCancelAppt.status).toBe(403);

            // CUSTOMER no puede marcar una cita como COMPLETED
            const custCompleteAppt = await request(app)
                .patch(`/api/appointments/${appointmentB1Id}/complete`)
                .set('Authorization', `Bearer ${tokenCustomerB1}`)
                .set('x-tenant-id', tenantBId);

            expect(custCompleteAppt.status).toBe(403);

            // BARBER sí puede marcar la cita como COMPLETED y se calcula su comisión (50% de 250 = 125)
            const completeRes = await request(app)
                .patch(`/api/appointments/${appointmentB1Id}/complete`)
                .set('Authorization', `Bearer ${tokenBarberB}`)
                .set('x-tenant-id', tenantBId);

            expect(completeRes.status).toBe(200);
            expect(completeRes.body.status).toBe('COMPLETED');
            expect(completeRes.body.commission).toBeDefined();
            const commissionAmount =
                typeof completeRes.body.commission === 'object'
                    ? completeRes.body.commission.amount ?? completeRes.body.commission.commissionAmount
                    : completeRes.body.commission;
            expect(Number(commissionAmount)).toBe(125);
        });
    });
});