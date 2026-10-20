# Memoria Atlas — Barber SaaS

## Última actualización
2026-07-20 (corrección post-aprobación: módulo `auth`)

## Arquitectura general
Monolito modular (Node.js + Express) con frontend React + Vite, multi-tenant de esquema compartido (`tenant_id`), base de datos MySQL. **6 módulos** de dominio: appointments, clients, services, employees, dashboard, **auth** (corrección post-aprobación). Documentación completa en `ARCHITECTURE.md`.

**Estado: Aprobada oficialmente por Ares** (v1.0) como arquitectura oficial del MVP. Validado cumplimiento con PRODUCT.md, DECISIONS.md, FUNCTIONAL_REQUIREMENTS.md; coherencia con ROADMAP.md; ausencia de sobreingeniería.

**⚠️ Corrección pendiente de re-validación por Ares (v1.0.1):** se detectó, durante el inicio de implementación por Forge, que faltaba un módulo `auth/` explícito dueño de la entidad `User`. Ya documentado en `ARCHITECTURE.md` Secciones 5.1 y 10. No cambia ninguna otra decisión previa.

## Tecnologías elegidas
- Frontend: React + Vite + JavaScript (sin TypeScript)
- Backend: Node.js + Express + JavaScript (sin TypeScript)
- Base de datos: MySQL
- Infraestructura: Render o Railway (todo el sistema, región pendiente)
- Autenticación: JWT sin estado (tenant_id + roles embebidos, expiración 8h)

## Decisiones técnicas importantes
1. **Multi-tenant shared schema** — un `tenant_id` discrimina cada barbería-cliente; 1 tenant = 1 sucursal en el MVP.
2. **Aislamiento de tenants en 3 capas** — middleware de contexto, repositorio base con scoping automático, constraints de BD.
3. **Monolito modular** (no microservicios) — módulos con fronteras de contrato explícitas, extraíbles a futuro sin reescritura.
4. **Stack ajustado a la experiencia real del equipo** — JS puro (no TS) en backend y frontend; Vite confirmado para frontend.
5. **MySQL sobre MongoDB** — el dominio es relacional (citas, conflictos de horario, relaciones cliente-servicio-empleado).
6. **`User` separado de `Employee`** — desacopla autenticación de datos operativos; coherente con D-004.
7. **Dashboard sin entidad propia** — capa de agregación de solo lectura sobre otras entidades.
8. **Soft delete universal** — ninguna entidad de negocio se borra físicamente (RF-CLI-006, RF-SER-004, RF-EMP-007).
9. **Máquina de estados de citas** — transiciones explícitas, `Finalizada`/`Cancelada` terminales.
10. **Conflictos de horario con `SELECT ... FOR UPDATE`** — transacción MySQL nativa para evitar doble reserva por condición de carrera.
11. **Módulo `auth` independiente** (corrección post-aprobación) — dueño exclusivo de la entidad `User` y su ciclo de vida (login, creación de cuenta, cambio de contraseña); distinto del middleware `shared/middleware/auth.js`, que solo verifica el JWT en cada request. `employees` referencia `user_id` pero nunca accede directamente a la tabla `users`.

## Restricciones del proyecto
- Equipo: pequeño (1-4 devs), experiencia en Node.js/Express/React/JS puro (sin TypeScript).
- Tiempo: no especificado formalmente.
- Presupuesto/infra: cloud administrado (PaaS), sin gestión de servidores propia.
- Escala esperada: MVP en validación, sin multi-sucursal ni multiempresa todavía (reservado para v2.0).

## Estándares establecidos
- Organización de carpetas feature-based (por módulo de dominio), no por tipo técnico.
- Ningún módulo importa archivos internos de otro módulo — solo su `index.js` público.
- Todo acceso a BD pasa por repositorio base compartido.
- `tenant_id` nunca viaja en el body de una request — siempre se deriva del JWT.
- Sin `DELETE` físico sobre entidades de negocio — todo es `PATCH` de estado.
- Nomenclatura: `camelCase` (archivos), `PascalCase` (entidades), `snake_case` (tablas MySQL).

## Roadmap técnico
- [x] Sprint 1 — Product Discovery (Ares)
- [x] Arquitectura de alto nivel (Atlas) — 7 iteraciones aprobadas
- [x] Validación y aprobación oficial de la arquitectura (Ares) — Tarea 5 del Sprint 1 cerrada
- [ ] Implementación del MVP (Forge) — **fase activa**
- [ ] Validación/QA (Sentinel)
- [ ] v1.1 — Optimización (recordatorios, confirmaciones, dashboard mejorado)
- [ ] v2.0 — Expansión (inventario, POS, pagos, multi-sucursal, multiempresa)

## Riesgos detectados (abiertos)
- Cumplimiento de límites entre módulos depende de code review manual (sin linter de arquitectura aún).
- JWT no revocable antes de expiración — mitigado con expiración corta + verificación de `active`.
- `schedule` como JSON simple sin soporte de excepciones (vacaciones/festivos) — evolucionará a tabla `Availability` en v1.1 si se necesita.
- Región de datacenter de despliegue aún no definida.

## Pendiente de definir
- Ubicación geográfica real de las primeras barberías-cliente (para elegir región de Render/Railway).
- Si el equipo crece más allá de 2-3 devs, evaluar `eslint-plugin-boundaries` para reforzar límites entre módulos.
- **Prioritario:** comunicar a Ares la corrección del módulo `auth` (v1.0.1) para su validación formal, antes de que Forge continúe construyendo sobre esta estructura (WF-002/WF-003/WF-006).

