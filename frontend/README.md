# Bingo — Frontend

Interfaz web responsiva para el sistema de gestión de papelería. Está desarrollada con React y Vite y consume la API NestJS sin modificar sus endpoints.

## Requisitos

- Node.js 20.19+ o 22.12+
- Backend en ejecución y accesible desde el navegador

## Configuración local

1. Instala dependencias con `npm install`.
2. Copia `.env.example` a `.env.local`.
3. Ajusta `VITE_API_URL` si el backend no está en `http://localhost:3001`.
4. Inicia la interfaz con `npm run dev`.

El frontend quedará disponible en `http://localhost:5173`. La dirección configurada debe ser accesible desde el navegador y el backend debe permitir el origen del frontend mediante CORS.

## reCAPTCHA

Para habilitarlo, define `VITE_RECAPTCHA_ENABLED=true` y `VITE_RECAPTCHA_SITE_KEY` con la clave pública de reCAPTCHA v2 Checkbox. Agrega `localhost` a los dominios permitidos de la clave en la consola de Google; si abres la interfaz mediante `127.0.0.1`, autoriza ese dominio también. El backend debe tener habilitada la verificación y su clave secreta correspondiente. El token se envía al iniciar sesión y solicitar recuperación de contraseña. Reinicia Vite después de cambiar `.env.local`; las variables `VITE_*` se leen al iniciar el servidor.

## Funcionalidades

- Inicio, cierre y persistencia de sesión con JWT; permisos de administración según el rol devuelto por la API.
- Gestión de catálogo, clientes, ventas, servicios, inventario, compras, finanzas, equipo y bitácora.
- Formularios con restricciones y mensajes de validación.
- Estadísticas gráficas y descarga de reportes PDF servidos por el backend.
- Recuperación y cambio de contraseña; la fortaleza se valida antes de enviar el formulario.
- Diseño adaptable a pantallas móviles y de escritorio.

## Validación

- `npm run lint`
- `npm run build`
