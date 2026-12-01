const swaggerSpec = {
  openapi: '3.0.0',
  info: {
    title: 'CineAPI',
    version: '1.0.0',
    description: 'API RESTful para la gestión de un catálogo de películas conectada a PostgreSQL (Supabase). Incluye autenticación por API Key, validación con Joi y soporte para pruebas en Thunder Client, HTTPie o cURL.'
  },
  servers: [
    {
      url: 'https://proyecto-api-two.vercel.app',
      description: 'Servidor en producción (Vercel)'
    },
    {
      url: 'https://localhost:3000',
      description: 'Servidor local HTTPS'
    }
  ],
  components: {
    securitySchemes: {
      ApiKeyAuth: {
        type: 'apiKey',
        in: 'header',
        name: 'x-api-key',
        description: 'Introduce la API Key obtenida mediante POST /login (por defecto: Karely123).'
      }
    },
    schemas: {
      LoginRequest: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: {
            type: 'string',
            format: 'email',
            example: 'karely@api.com',
            description: 'Correo electrónico registrado'
          },
          password: {
            type: 'string',
            minLength: 6,
            example: 'karely123',
            description: 'Contraseña de acceso'
          }
        }
      },
      LoginResponse: {
        type: 'object',
        properties: {
          mensaje: { type: 'string', example: 'Inicio de sesión exitoso' },
          apiKey: { type: 'string', example: 'Karely123' }
        }
      },
      PeliculaInput: {
        type: 'object',
        required: ['titulo', 'genero', 'año', 'duracion'],
        properties: {
          titulo: { type: 'string', example: 'Interstellar', description: 'Título de la película' },
          genero: { type: 'string', example: 'Ciencia Ficción', description: 'Género cinematográfico' },
          año: { type: 'integer', example: 2014, description: 'Año de estreno' },
          duracion: { type: 'integer', example: 169, description: 'Duración en minutos' },
          foto: { type: 'string', example: 'default.jpg', description: 'Nombre de archivo o URL de portada' }
        }
      },
      Pelicula: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1, description: 'Identificador único autoincremental' },
          titulo: { type: 'string', example: 'Interstellar' },
          genero: { type: 'string', example: 'Ciencia Ficción' },
          año: { type: 'integer', example: 2014 },
          duracion: { type: 'integer', example: 169 },
          foto: { type: 'string', example: 'default.jpg' }
        }
      },
      ListadoPeliculasResponse: {
        type: 'object',
        properties: {
          total: { type: 'integer', example: 2 },
          peliculas: {
            type: 'array',
            items: { $ref: '#/components/schemas/Pelicula' }
          }
        }
      },
      ErrorResponse: {
        type: 'object',
        properties: {
          error: { type: 'boolean', example: true },
          status: { type: 'integer', example: 404 },
          mensaje: { type: 'string', example: 'Película no encontrada.' }
        }
      }
    }
  },
  paths: {
    '/login': {
      post: {
        tags: ['Autenticación'],
        summary: 'Iniciar sesión y obtener API Key',
        description: 'Valida las credenciales de usuario y devuelve la clave necesaria para el encabezado x-api-key.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/LoginRequest' }
            }
          }
        },
        responses: {
          200: {
            description: 'Autenticación correcta',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/LoginResponse' }
              }
            }
          },
          400: {
            description: 'Datos de entrada inválidos',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
          },
          401: {
            description: 'Credenciales incorrectas',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
          }
        }
      }
    },
    '/peliculas': {
      get: {
        tags: ['Películas'],
        summary: 'Obtener el listado completo de películas',
        security: [{ ApiKeyAuth: [] }],
        parameters: [
          {
            name: 'genero',
            in: 'query',
            required: false,
            schema: { type: 'string' },
            example: 'Ciencia Ficción',
            description: 'Filtra las películas por género exacto (query string opcional)'
          }
        ],
        responses: {
          200: {
            description: 'Listado de películas obtenido correctamente',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ListadoPeliculasResponse' }
              }
            }
          },
          401: {
            description: 'API Key faltante o inválida',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
          }
        }
      },
      post: {
        tags: ['Películas'],
        summary: 'Registrar una nueva película',
        security: [{ ApiKeyAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/PeliculaInput' }
            }
          }
        },
        responses: {
          201: {
            description: 'Película creada exitosamente',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Pelicula' }
              }
            }
          },
          400: {
            description: 'Error de validación en el payload enviado',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
          },
          401: {
            description: 'API Key faltante o inválida',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
          }
        }
      }
    },
    '/peliculas/{id}': {
      get: {
        tags: ['Películas'],
        summary: 'Consultar una película por su ID',
        security: [{ ApiKeyAuth: [] }],
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'integer' },
            example: 1,
            description: 'ID numérico de la película'
          }
        ],
        responses: {
          200: {
            description: 'Película encontrada',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Pelicula' }
              }
            }
          },
          400: {
            description: 'ID no numérico',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
          },
          401: {
            description: 'API Key faltante o inválida',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
          },
          404: {
            description: 'Película no encontrada',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
          }
        }
      },
      put: {
        tags: ['Películas'],
        summary: 'Actualizar una película existente',
        security: [{ ApiKeyAuth: [] }],
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'integer' },
            example: 1,
            description: 'ID numérico de la película a actualizar'
          }
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/PeliculaInput' }
            }
          }
        },
        responses: {
          200: {
            description: 'Película actualizada correctamente',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Pelicula' }
              }
            }
          },
          400: {
            description: 'Datos inválidos',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
          },
          401: {
            description: 'API Key faltante o inválida',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
          },
          404: {
            description: 'Película no encontrada',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
          }
        }
      },
      delete: {
        tags: ['Películas'],
        summary: 'Eliminar una película por su ID',
        security: [{ ApiKeyAuth: [] }],
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'integer' },
            example: 1,
            description: 'ID numérico de la película a eliminar'
          }
        ],
        responses: {
          200: {
            description: 'Película eliminada correctamente',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    mensaje: { type: 'string', example: 'Película eliminada correctamente' },
                    pelicula: { $ref: '#/components/schemas/Pelicula' }
                  }
                }
              }
            }
          },
          401: {
            description: 'API Key faltante o inválida',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
          },
          404: {
            description: 'Película no encontrada',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } }
          }
        }
      }
    }
  }
};

module.exports = swaggerSpec;