Barber SaaS

Barber SaaS es una plataforma web multi-tenant enfocada en la administración integral de barberías, construida sobre TypeScript, Express, Prisma 7 y PostgreSQL bajo los principios de Clean Architecture / DDD-Lite.

🚦 Estado Actual del Proyecto

Actualmente el proyecto ha completado la fase de cimentación e infraestructura multi-tenant y se encuentra activo en el Sprint 3 (Módulo de Barberos y Horarios Operativos).

Sprint 1 (Product Discovery & Arquitectura Base): 🟢 COMPLETADO

Sprint 2 (Auth, Multi-Tenant & Catálogo de Servicios): 🟢 COMPLETADO (Sincronizado en main)

Sprint 3 (Gestión de Personal, Barberos y Horarios Operativos): 🟡 EN PROGRESO

🛠️ Stack Tecnológico

Lenguaje: TypeScript (compilación estricta con strict: true y exactOptionalPropertyTypes)

Framework HTTP: Express.js

ORM & Persistencia: Prisma 7 + PostgreSQL

Seguridad: JSON Web Tokens (JWT) & Bcrypt

Arquitectura: Clean Architecture / DDD-Lite (Domain, Application, Infrastructure)

Aislamiento Multi-Tenant: Contexto explícito por tenantId e inspección de encabezado x-tenant-id

📑 Historial de Sprints

🟢 SPRINT 2: Infraestructura, Auth & Servicios (COMPLETADO)

Durante el Sprint 2 se estableció la infraestructura funcional del backend, el onboarding de barberías y el catálogo comercial:

Infraestructura Base & Multi-Tenancy: Configuración de Express, Prisma 7, PostgreSQL y middlewares de autenticación (authMiddleware) y contexto de tenant.

WO-001 — Onboarding & Auth (RF-01 / RF-02):

Registro atómico de Tenant + usuario administrador (OWNER) en POST /api/tenants/register.

Autenticación JWT y hashing de contraseñas con bcrypt en POST /api/auth/login.

WO-002 — Catálogo de Servicios (RF-05):

Creación, actualización y listado de servicios por tenant (POST /api/services, GET /api/services, PUT /api/services/:id).

Validación de invariantes de negocio (durationMin > 0 y price >= 0) (TC-SERV-01).

Decisión de Arquitectura ADR-004: Desacople del modelo global SuperAdmin de los usuarios asociados a un tenantId e incorporación del rol CUSTOMER.

Sincronización: Toda la base de código probada y consolidada en la rama main de GitHub.

🟡 SPRINT 3: Personal, Barberos y Horarios (EN PROGRESO)

Durante este sprint se implementa el módulo de Gestión de Personal, Barberos y Horarios Operativos (RF-03 / RF-04):

WO-003 — Módulo de Barberos y Horarios:

Modelo Prisma actualizado con SuperAdmin, BarberProfile (comisiones y especialidades) y Schedule (matriz de horarios semanales HH:mm).

Casos de uso atómicos para la creación de perfil de barbero (POST /api/barbers), gestión de disponibilidad semanal (PUT /api/barbers/:id/schedules) y consulta por tenant (GET /api/barbers).

Control de acceso RBAC restringido (OWNER, ADMIN).

Pruebas End-to-End con Postman (TC-USER-01 / TC-BARB-01).

📚 Documentación Técnica

El proyecto cuenta con documentación estandarizada en la raíz del repositorio:

PRODUCT.md — Visión general, propuesta de valor y Product Discovery.

FUNCTIONAL_REQUIREMENTS.md — Matriz de Requisitos Funcionales (RF-01 a RF-06).

DECISIONS.md — Registro de Decisiones de Arquitectura (ADR-001 a ADR-004).

ARCHITECTURE.md — Definición de capas Clean Architecture y DDD-Lite.

SPRINTS.md — Planificación detallada de Work Orders (WO) y Sprints DevOS.

⚙️ Configuración e Instalación Local

1. Requisitos Previos

Node.js (v18+)

PostgreSQL

npm / pnpm

2. Instalación de Dependencias

cd backend
npm install


3. Variables de Entorno

Crea un archivo .env en la raíz de backend/ con las siguientes variables:

PORT=3000
DATABASE_URL="postgresql://usuario:password@localhost:5432/barbersaas?schema=public"
JWT_SECRET="tu_secreto_super_seguro"


4. Migración de Base de Datos

npx prisma migrate dev


5. Ejecución en Desarrollo

npm run dev


🤝 Metodología

El desarrollo se gestiona mediante la metodología DevOS, asegurando trazabilidad entre requisitos funcionales, decisiones de arquitectura, Work Orders (WO) y commits en Git.
