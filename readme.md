![CineAPI Banner](src/docs/cineapi-banner.svg)

API RESTful desarrollada con **Node.js**, **Express** y **PostgreSQL (Supabase)** para consultar y administrar un catálogo de películas. Diseñada para consumirse desde clientes HTTP como **Thunder Client**, **HTTPie** o **cURL**, con validación de esquemas mediante **Joi**, autenticación por **API Key** y documentación interactiva bajo el estándar **OpenAPI 3.0** (**Swagger UI** y **Scalar**).

🌐 **API publicada en producción:** [https://proyecto-api-two.vercel.app](https://proyecto-api-two.vercel.app)

---

## Rutas de documentación y consulta

| Ruta | Descripción |
| :--- | :--- |
| `/` | Portada general con enlaces a los recursos y lista de endpoints. |
| `/docs-scalar` | Documentación interactiva con **Scalar** (parámetros, payloads y modelos). |
| `/api-docs` | Documentación interactiva con **Swagger UI** y esquemas OpenAPI 3.0. |
| `/openapi` | Visor de la especificación JSON OpenAPI 3.0 (`/api-spec` devuelve el JSON puro). |
| `/peliculas/vista` | Vista de consulta visual del catálogo almacenado en Supabase. |
| `/errores` | Tabla de códigos de estado HTTP y estructura estándar de errores. |

---

## Autenticación

Los endpoints de `/peliculas` requieren el encabezado `x-api-key`. Para obtenerla, envía una petición `POST /login` con las siguientes credenciales de prueba:

* **Correo:** `karely@api.com`
* **Contraseña:** `karely123`
* **API Key:** `Karely123`

---

## Endpoints de la API (JSON)

| Método | Endpoint | Auth (`x-api-key`) | Descripción |
| :--- | :--- | :---: | :--- |
| `POST` | `/login` | No | Valida credenciales y devuelve la `apiKey`. |
| `GET` | `/peliculas` | Sí | Lista todas las películas (soporta filtro opcional `?genero=`). |
| `GET` | `/peliculas/:id` | Sí | Obtiene el detalle de una película por su ID. |
| `POST` | `/peliculas` | Sí | Registra una nueva película (validado con Joi). |
| `PUT` | `/peliculas/:id` | Sí | Actualiza los datos de una película existente. |
| `DELETE` | `/peliculas/:id` | Sí | Elimina una película por su ID. |

---

## Ejemplos de uso (Thunder Client / HTTPie / cURL)

### Con HTTPie
```bash
# Obtener API Key
http POST [https://proyecto-api-two.vercel.app/login](https://proyecto-api-two.vercel.app/login) email=karely@api.com password=karely123

# Listar películas
http GET [https://proyecto-api-two.vercel.app/peliculas](https://proyecto-api-two.vercel.app/peliculas) x-api-key:Karely123

# Crear película
http POST [https://proyecto-api-two.vercel.app/peliculas](https://proyecto-api-two.vercel.app/peliculas) x-api-key:Karely123 \
  titulo="Interstellar" genero="Ciencia Ficción" año:=2014 duracion:=169 foto="default.jpg"