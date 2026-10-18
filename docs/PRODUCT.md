# PRODUCT.md

# Barber SaaS

## Visión del producto

Barber SaaS es una plataforma web diseñada para digitalizar y centralizar la administración operativa de barberías, permitiendo gestionar citas, clientes, servicios, personal y métricas del negocio desde un solo lugar.

Su propósito es reemplazar procesos manuales y herramientas dispersas por una solución moderna, intuitiva y escalable que mejore la eficiencia operativa de cualquier barbería y la experiencia de sus clientes.

---

# Problema que resuelve

Actualmente, muchas barberías administran su operación diaria mediante herramientas dispersas como WhatsApp, llamadas telefónicas, libretas o registros manuales.

Esta forma de trabajo provoca:

- Errores en la programación de citas.
- Pérdida de información.
- Dificultad para medir el desempeño del negocio.
- Dependencia del conocimiento del personal.
- Experiencias inconsistentes para los clientes.

Barber SaaS busca centralizar estos procesos en una sola plataforma para facilitar la administración del negocio y apoyar la toma de decisiones mediante información confiable.

---

# Público objetivo

Barber SaaS está dirigido principalmente a barberías pequeñas y medianas que buscan digitalizar la administración de su negocio mediante una plataforma sencilla, moderna y accesible.

El cliente principal es el propietario o administrador de la barbería, quien toma la decisión de adquirir el servicio.

Los usuarios de la plataforma incluyen:

- Propietario
- Administrador
- Recepcionista
- Barbero

Aunque el producto nace enfocado en barberías, su diseño considera una arquitectura flexible que permita evolucionar hacia otros negocios de servicios sin comprometer el enfoque del MVP.

---

# Alcance del MVP

El MVP incluirá únicamente los siguientes módulos:

## Gestión de citas

- Crear citas.
- Editar citas.
- Cancelar citas.
- Reprogramar citas.
- Visualizar agenda.

## Gestión de clientes

- Registro de clientes.
- Consulta.
- Historial básico.

## Gestión de servicios

- CRUD de servicios.
- Duración.
- Precio.

## Gestión de empleados

- Registro.
- Horarios.
- Asignación de citas.

## Dashboard básico

- Citas del día.
- Clientes atendidos.
- Servicios más solicitados.

---

# Fuera del MVP

- Inventario.
- Punto de venta (POS).
- Facturación.
- Nómina.
- Programa de lealtad.
- Aplicación móvil.
- Inteligencia Artificial.
- Integración automática con WhatsApp.
- Pagos en línea.
- Multi-sucursal.
- Marketplace.
- Reservas públicas desde un sitio web.

---

# Actores del sistema

Barber SaaS contempla los siguientes actores dentro de su modelo de negocio:

## Propietario (Owner)

Responsable del negocio y de la toma de decisiones estratégicas.

Responsabilidades:

- Dirigir el negocio.
- Supervisar la operación.
- Consultar indicadores.
- Gestionar la configuración general.

---

## Administrador (Administrator)

Responsable de la operación diaria de la barbería.

Responsabilidades:

- Coordinar al personal.
- Administrar clientes.
- Gestionar servicios.
- Supervisar la agenda diaria.

---

## Recepcionista (Receptionist)

Responsable de la atención inicial y la organización de la agenda.

Responsabilidades:

- Agendar citas.
- Reprogramar citas.
- Cancelar citas.
- Registrar clientes.
- Recibir clientes.

---

## Barbero (Barber)

Responsable de prestar los servicios ofrecidos por la barbería.

Responsabilidades:

- Consultar su agenda.
- Atender clientes.
- Actualizar el estado de las citas.
- Gestionar su disponibilidad.

---

## Cliente (Customer)

Actor externo durante el MVP.

Responsabilidades:

- Solicitar servicios.
- Asistir a las citas.

En versiones futuras podrá interactuar directamente con la plataforma mediante un portal de reservas.

---

# Jerarquía organizacional

La estructura organizacional considerada para el MVP es la siguiente:

1. Propietario
2. Administrador
3. Recepcionista
4. Barbero
5. Cliente (Actor externo)

Esta jerarquía representa la organización del negocio y no define permisos técnicos dentro del sistema.

---

# Requisitos funcionales del MVP

El MVP de Barber SaaS estará conformado por cinco módulos funcionales.

## Gestión de citas

RF-CIT-01 al RF-CIT-08

## Gestión de clientes

RF-CLI-01 al RF-CLI-07

## Gestión de servicios

RF-SER-01 al RF-SER-07

## Gestión de empleados

RF-EMP-01 al RF-EMP-08

## Dashboard

RF-DAS-01 al RF-DAS-07

En total, el MVP contempla 37 requisitos funcionales, todos ellos derivados de necesidades reales identificadas durante el Product Discovery.