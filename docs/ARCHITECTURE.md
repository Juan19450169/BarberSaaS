# ARCHITECTURE.md — Barber SaaS

## Versión
v1.0 — Diseño de arquitectura para el MVP

## Autor
Atlas (Software Architect, DevOS)

## Objetivo del documento
Este documento define la arquitectura de alto nivel de Barber SaaS, resultado de 7 iteraciones de diseño aprobadas. Sirve como referencia para Forge (implementación) y Sentinel (validación/QA).

Trazabilidad con: `PRODUCT.md`, `DECISIONS.md`, `FUNCTIONAL_REQUIREMENTS.md`, `ROADMAP.md`.

---

## 1. Modelo de Tenancy

**Decisión:** Multi-tenant con esquema compartido (shared schema) y discriminador `tenant_id` en todas las tablas de dominio. MVP = 1 tenant = 1 sucursal.

**Justificación:** simplicidad operativa para etapa de validación (D-001, D-006, D-007); base extensible para v2.0 (multi-sucursal/multiempresa, D-002) sin rediseño.

**Alternativas descartadas:** single-tenant por cliente (sobreingeniería operativa), schema-per-tenant (complejidad de migraciones desproporcionada).

### Mitigación de riesgo — Aislamiento entre tenants (defensa en 3 capas)

1. **Middleware de contexto:** `tenant_id` se resuelve exclusivamente del usuario autenticado (JWT), nunca del input del cliente.
2. **Repositorio base con scoping automático:** ningún módulo accede a BD directamente; todo pasa por un repositorio base que inyecta `WHERE tenant_id = :contexto`.
3. **Constraints a nivel de BD:** `tenant_id` indexado en todas las tablas de dominio; relaciones entre entidades validan pertenencia al mismo tenant.

**Alternativa evaluada y descartada:** Row-Level Security (RLS) nativo — más robusto pero prematuro para el MVP; candidato para v2.0.

---

## 2. Estilo Arquitectónico

**Decisión:** Monolito modular. Una sola aplicación desplegable, dividida en módulos con fronteras de dominio explícitas: `appointments`, `clients`, `services`, `employees`, `dashboard`.

**Justificación:** simplicidad operativa (un despliegue, una BD, un pipeline CI/CD) + escalabilidad futura (D-002): los módulos ya están separados por contrato, permitiendo extraerlos a microservicios en v2.0 sin reescritura si el negocio lo justifica.

**Alternativas descartadas:** microservicios (sobreingeniería para 37 RF y equipo pequeño), monolito sin fronteras internas (compromete D-002 y el principio de Roadmap "diseñar para crecer").

**Riesgo detectado:** degeneración hacia código entrelazado si no se respetan los límites de módulo. Mitigado en la Sección 5 (estructura de carpetas).

---

## 3. Stack Tecnológico

| Capa | Elección | Justificación |
|---|---|---|
| Backend | Node.js + Express + JavaScript | Coincide con la experiencia real del equipo (Forge); evita curva de aprendizaje innecesaria |
| Frontend | React + Vite + JavaScript | Estándar actual para proyectos React nuevos; coincide con experiencia del equipo |
| Base de datos | MySQL | El dominio es inherentemente relacional (citas, conflictos de horario, relaciones cliente-servicio-empleado); soporta integridad referencial y transacciones ACID necesarias para el control de conflictos (Sección 6) |
| Infraestructura | Render o Railway (todo el sistema) | Backend Express requiere ejecución persistente (pool de conexiones a MySQL) — incompatible con el modelo serverless de Vercel; un solo proveedor reduce complejidad operativa |

**Descartado:** TypeScript (el equipo nunca ha trabajado con él — priorizar simplicidad de adopción sobre beneficio teórico). Vercel para el sistema completo (fuerza fragmentación serverless, contradice el monolito modular).

**Pendiente de definir:** región específica del datacenter, según ubicación real de las primeras barberías-cliente.

---

## 4. Modelo de Dominio

### Entidades principales

- **Tenant** — negocio/barbería (base del modelo de tenancy).
- **User** — identidad y acceso (email, password_hash, roles). Separado de `Employee` para desacoplar autenticación de datos operativos (coherente con D-004).
- **Employee** — perfil operativo del personal: horario (`schedule` JSON), servicios autorizados (RF-EMP-001 a 008).
- **Client** — RF-CLI-001 a 007.
- **Service** — duración y precio (RF-SER-001 a 007).
- **Appointment** — cita con estado, cliente, empleado asignado (RF-CIT-001 a 008).
- **AppointmentService** (tabla puente) — una cita puede incluir varios servicios (RF-SER-007).
- **EmployeeService** (tabla puente) — un empleado puede estar autorizado para varios servicios (RF-EMP-008).

**Dashboard no tiene entidad propia** — es una capa de agregación de solo lectura sobre las entidades anteriores, filtrada por `tenant_id` y período (RF-DAS-001 a 007).

Todas las entidades de dominio (excepto tablas puente) implementan **soft delete** vía campo `active`/`status` — nunca se elimina físicamente un registro (RF-CLI-006, RF-SER-004, RF-EMP-007).

**Riesgo documentado:** `schedule` como JSON simple es adecuado para el MVP; si en v1.1 se requieren excepciones de horario (vacaciones, festivos), evolucionará a tabla `Availability` — cambio localizado.

---

## 5. Estructura de Carpetas y Estándares Técnicos

Organización **feature-based** (por módulo de dominio), no por tipo técnico. Cada módulo backend sigue capas internas: `domain/`, `application/`, `infrastructure/`, `interface/`, con un único punto de entrada público (`index.js`).

### 5.1 — Módulo `auth` (adición — ver Sección 10, corrección post-aprobación)

La entidad `User` (Sección 4) y su ciclo de vida (login, creación de cuenta, cambio de contraseña, validación de credenciales) requieren un módulo propio, `modules/auth/`, con las mismas 4 capas que los demás módulos:

```
modules/
├── auth/
│   ├── domain/          # Entidad User, reglas de rol
│   ├── application/     # Casos de uso: login, crear cuenta, cambiar contraseña
│   ├── infrastructure/  # UserRepository (vía repositorio base, mismo tenant scoping)
│   ├── interface/       # POST /api/auth/login
│   └── index.js         # Expone: verifyCredentials(), getUserById() — nada más
```

**No es un 6º módulo de negocio** en el sentido de `FUNCTIONAL_REQUIREMENTS.md` (no mapea a un bloque de RF propio) — es infraestructura de identidad y acceso, pero con reglas de negocio reales (hash de contraseña, validación de roles), por lo que no puede vivir dentro de `shared/` (reservado para infraestructura técnica sin reglas de negocio propias).

**Diferencia con `shared/middleware/auth.js`:** el middleware compartido *verifica* el JWT en cada request (transversal, usado por todos los módulos); `modules/auth/` es el *dueño* de los datos y reglas de la entidad `User`. Ambos coexisten.

**Regla de acceso:** `modules/employees/` puede almacenar una referencia `user_id`, pero nunca accede directamente a la tabla `users` — debe pasar por lo que `modules/auth/index.js` expone (ej. `getUserById()`), respetando la regla de no-importación entre internals de módulos (punto 1 de los estándares obligatorios).

### Estándares obligatorios

1. Ningún módulo importa archivos internos de otro módulo — solo lo expuesto en su `index.js`.
2. Todo acceso a base de datos pasa por el repositorio base compartido (scoping automático de `tenant_id`).
3. `tenant_id` nunca viaja en el body de una request.
4. `Dashboard` es de solo lectura entre módulos — nunca escribe en tablas de otros módulos.
5. Nomenclatura: carpetas/archivos en `camelCase`, entidades de dominio en `PascalCase`, tablas MySQL en `snake_case`.

**Riesgo detectado:** cumplimiento depende de disciplina en code review. Mitigación futura sugerida (no bloqueante): `eslint-plugin-boundaries` cuando el equipo crezca.

---

## 6. Diseño de API

### Convenciones REST
- Rutas en plural por módulo: `/api/appointments`, `/api/clients`, `/api/services`, `/api/employees`, `/api/dashboard`.
- Sin `DELETE` físico sobre entidades de negocio — todo cambio de estado es `PATCH` (ej. `/:id/cancel`, `/:id/reschedule`, `/:id/deactivate`), preservando historial (D-007).

### Autenticación
**JWT sin estado**, con `tenant_id` y `roles` embebidos en el payload. Expiración corta (8 horas). Verificación adicional de `active=true` del usuario en requests críticas, dado que JWT no es revocable antes de su expiración.

**Descartado:** sesiones server-side (requeriría Redis — infraestructura no justificada en el MVP).

### Máquina de estados de la cita (RF-CIT-006)

```
Programada → Confirmada → En proceso → Finalizada
     ↓             ↓             ↓
  Cancelada    Cancelada    Cancelada
```

`Finalizada` y `Cancelada` son estados terminales. Toda cancelación exige `cancel_reason` (RF-CIT-004). Validación de transiciones vive en `modules/appointments/application/`.

---

## 7. Validación de Conflictos de Horario (RF-CIT-007)

**Definición de conflicto:** superposición de rangos de tiempo (`scheduled_at` + suma de duraciones de servicios asociados) para un mismo `employee_id`, excluyendo citas `Canceladas`.

**Protección de concurrencia:** transacción con `SELECT ... FOR UPDATE` sobre las citas del empleado en la ventana de tiempo relevante, antes del insert — evita doble reserva por condición de carrera entre recepcionistas concurrentes. Capacidad nativa de MySQL, sin infraestructura adicional (locks distribuidos descartados por sobreingeniería).

**Validación adicional:** la cita debe caer dentro del horario laboral del empleado (`schedule`, RF-EMP-005) antes de evaluar conflictos con otras citas.

---

## 8. Resumen de responsabilidades

### Forge (implementación)
- Middleware de resolución de `tenant_id` y repositorio base con scoping automático.
- Estructura de módulos según Sección 5.
- Autenticación JWT y validador de transiciones de estado.
- Cálculo de rangos de tiempo y transacción con bloqueo para conflictos de horario.

### Sentinel (validación/QA)
- Pruebas de aislamiento entre tenants.
- Pruebas de transiciones de estado inválidas.
- Pruebas de expiración/verificación de token.
- Pruebas de conflicto de horario simple y de concurrencia (doble reserva simultánea).
- Pruebas de que una cita cancelada libera el horario.
- Pruebas de rechazo fuera de horario laboral.

---

## 9. Riesgos abiertos (para seguimiento)

| Riesgo | Mitigación actual | Revisar en |
|---|---|---|
| Disciplina de límites entre módulos depende de code review | Ninguna herramienta automática aún | Cuando el equipo crezca (v1.1+) |
| JWT no revocable antes de expiración | Expiración corta + verificación de `active` | Si se vuelve problema real |
| `schedule` como JSON simple sin excepciones | N/A | v1.1, si se requieren vacaciones/festivos |
| Región de despliegue no definida | N/A | Antes de desplegar, según mercado objetivo |

---

## Historial

### v1.0
- Documento generado tras la aprobación de las 7 iteraciones de diseño del Sprint 1 → Sprint 2 (Arquitectura).
- Validado y aprobado oficialmente por Ares como la arquitectura oficial del MVP de Barber SaaS, confirmando cumplimiento con `PRODUCT.md`, `DECISIONS.md` y `FUNCTIONAL_REQUIREMENTS.md`, coherencia con `ROADMAP.md`, y ausencia de sobreingeniería.
- Estado: **Aprobada**. Tarea 5 del Sprint 1 (Solicitar arquitectura de alto nivel — Atlas) cerrada.
- Siguiente fase del workflow: implementación a cargo de Forge.
