# Functional Requirements

## Objetivo

Documentar los requisitos funcionales oficiales de Barber SaaS.

Este documento representa la especificación funcional del MVP y servirá como referencia para arquitectura, implementación, pruebas y evolución del producto.

---

# Convenciones

Formato:

RF-[MÓDULO]-XXX

Donde:

- CIT = Gestión de citas
- CLI = Gestión de clientes
- SER = Gestión de servicios
- EMP = Gestión de empleados
- DAS = Dashboard

Todos los requisitos definidos en este documento pertenecen al MVP.

---

# 1. Gestión de Citas

## RF-CIT-001
El sistema permitirá registrar una nueva cita para un cliente.

## RF-CIT-002
El sistema permitirá consultar la agenda de citas por día.

## RF-CIT-003
El sistema permitirá reprogramar una cita existente.

## RF-CIT-004
El sistema permitirá cancelar una cita registrando el motivo de cancelación.

## RF-CIT-005
El sistema permitirá asignar una cita a un barbero disponible.

## RF-CIT-006
El sistema permitirá consultar el estado de una cita.

Estados iniciales:

- Programada
- Confirmada
- En proceso
- Finalizada
- Cancelada

## RF-CIT-007
El sistema evitará registrar citas con conflictos de horario para un mismo barbero.

## RF-CIT-008
El sistema permitirá consultar el historial de citas de un cliente.

---

# 2. Gestión de Clientes

## RF-CLI-001
El sistema permitirá registrar un nuevo cliente.

## RF-CLI-002
El sistema permitirá consultar la información de un cliente.

## RF-CLI-003
El sistema permitirá actualizar la información de un cliente.

## RF-CLI-004
El sistema permitirá buscar clientes por nombre o teléfono.

## RF-CLI-005
El sistema permitirá consultar el historial de servicios y citas de un cliente.

## RF-CLI-006
El sistema permitirá marcar un cliente como inactivo sin eliminar su información histórica.

## RF-CLI-007
El sistema permitirá visualizar información básica del cliente durante el proceso de agendamiento.

---

# 3. Gestión de Servicios

## RF-SER-001
El sistema permitirá registrar un nuevo servicio.

## RF-SER-002
El sistema permitirá consultar el catálogo de servicios disponibles.

## RF-SER-003
El sistema permitirá actualizar la información de un servicio.

## RF-SER-004
El sistema permitirá marcar un servicio como inactivo sin eliminar su historial.

## RF-SER-005
El sistema permitirá definir la duración estimada de cada servicio.

## RF-SER-006
El sistema permitirá definir el precio de cada servicio.

## RF-SER-007
El sistema permitirá asociar uno o más servicios a una cita.

---

# 4. Gestión de Empleados

## RF-EMP-001
El sistema permitirá registrar un nuevo empleado.

## RF-EMP-002
El sistema permitirá consultar la información de un empleado.

## RF-EMP-003
El sistema permitirá actualizar la información de un empleado.

## RF-EMP-004
El sistema permitirá asignar uno o más roles a un empleado.

## RF-EMP-005
El sistema permitirá definir la disponibilidad y horario laboral de cada empleado.

## RF-EMP-006
El sistema permitirá consultar la agenda asignada a cada empleado.

## RF-EMP-007
El sistema permitirá marcar un empleado como inactivo sin eliminar su historial.

## RF-EMP-008
El sistema permitirá asociar los servicios que un empleado está autorizado para realizar.

---

# 5. Dashboard

## RF-DAS-001
El sistema mostrará el número de citas programadas para el día.

## RF-DAS-002
El sistema mostrará el número de citas completadas.

## RF-DAS-003
El sistema mostrará el número de citas canceladas.

## RF-DAS-004
El sistema mostrará los servicios más solicitados.

## RF-DAS-005
El sistema mostrará los empleados con mayor número de servicios realizados.

## RF-DAS-006
El sistema mostrará el número total de clientes registrados.

## RF-DAS-007
El sistema permitirá filtrar la información del dashboard por período de tiempo.

Períodos iniciales:

- Hoy
- Semana
- Mes

---

# Trazabilidad

Todos los requisitos funcionales definidos en este documento mantienen trazabilidad con:

- PRODUCT.md
- DECISIONS.md

Especialmente con:

- D-001
- D-006
- D-007

---

# Historial

## v1.0

- Se crea la primera versión oficial del documento.
- Se documentan 37 requisitos funcionales.
- Se establecen cinco módulos funcionales para el MVP.
- Todos los requisitos quedan clasificados como parte del MVP.