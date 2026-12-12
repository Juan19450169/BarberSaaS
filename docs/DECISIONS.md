# DECISIONS.md

# Decisiones del proyecto Barber SaaS

---

## D-001

### Título

Las funcionalidades deberán responder a problemas reales del negocio.

### Estado

✅ Aprobada

### Descripción

Las funcionalidades del sistema estarán fundamentadas en entrevistas y conversaciones con propietarios de barberías, evitando definir características basadas únicamente en suposiciones.

### Impacto

- Product Discovery
- Arquitectura
- Desarrollo
- Validación del MVP

---

## D-002

### Título

Arquitectura preparada para evolucionar hacia otros negocios de servicios.

### Estado

✅ Aprobada

### Descripción

Barber SaaS se desarrollará inicialmente para barberías, pero su arquitectura deberá facilitar una futura adaptación a otros negocios de servicios sin requerir un rediseño completo.

### Impacto

- Modelo de dominio
- Arquitectura
- Escalabilidad

---

## D-003

### Título

El MVP estará compuesto únicamente por cinco módulos funcionales.

### Estado

✅ Aprobada

### Descripción

El MVP incluirá exclusivamente:

- Gestión de citas.
- Gestión de clientes.
- Gestión de servicios.
- Gestión de empleados.
- Dashboard básico.

Toda nueva funcionalidad deberá justificar que resuelve un pain point identificado durante el Product Discovery antes de incorporarse al Backlog.

### Impacto

- Alcance del proyecto
- Roadmap
- Priorización del desarrollo

---

## D-004

### Título

Propietario y Administrador representan actores distintos dentro del modelo de negocio.

### Estado

✅ Aprobada

### Descripción

Aunque una misma persona pueda desempeñar ambos roles, conceptualmente representan responsabilidades diferentes dentro de la operación de una barbería.

Esta separación facilita la evolución del producto hacia organizaciones con estructuras más complejas.

### Impacto

- Modelo de dominio.
- Arquitectura.
- Escalabilidad.

---

## D-005

### Título

Los actores definidos cubren completamente la operación del MVP.

### Estado

✅ Aprobada

### Descripción

El conjunto de actores:

- Propietario
- Administrador
- Recepcionista
- Barbero
- Cliente (Actor externo)

es suficiente para representar la operación principal de Barber SaaS durante el MVP.

No se incorporarán nuevos actores mientras no existan nuevos requerimientos de negocio que lo justifiquen.

### Impacto

- Product Discovery.
- Arquitectura.
- Modelo de dominio.

---

## D-006

### Título

El MVP estará conformado únicamente por cinco módulos funcionales.

### Estado

✅ Aprobada

### Descripción

La primera versión de Barber SaaS incluirá exclusivamente los siguientes módulos:

- Gestión de citas.
- Gestión de clientes.
- Gestión de servicios.
- Gestión de empleados.
- Dashboard básico.

Cualquier nueva funcionalidad deberá evaluarse para una versión posterior y no formará parte del MVP sin una justificación basada en necesidades del negocio.

### Impacto

- Alcance del producto.
- Product Discovery.
- Roadmap.

---

## D-007

### Título

Los requisitos funcionales del MVP deberán mantener trazabilidad con necesidades reales del negocio.

### Estado

✅ Aprobada

### Descripción

Todo requisito funcional incorporado al producto deberá responder a un problema identificado durante el Product Discovery o a una necesidad validada por los usuarios.

No se agregarán funcionalidades al MVP basadas únicamente en preferencias técnicas o suposiciones.

### Impacto

- Gestión de requisitos.
- Evolución del producto.
- Product Discovery.