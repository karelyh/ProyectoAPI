const express = require('express');
const path = require('path');
const fs = require('fs');
const https = require('https');
const morgan = require('morgan');
const Joi = require('joi');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const db = require('./db');
const validarApiKey = require('./middlewares/apikey');
const manejarError = require('./middlewares/errores');
const validarJoi = require('./middlewares/validarJoi');

const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./swagger');
const { SwaggerTheme } = require('swagger-themes');

const app = express();
const PORT = process.env.PORT || 3000;

// Rutas estáticas para imágenes y recursos
app.use('/docs', express.static(path.join(__dirname, 'docs')));
app.use('/files', express.static(path.join(__dirname, 'routers', 'files')));
app.use(express.static(path.join(__dirname, 'public')));
app.get('/favicon.ico', (req, res) => res.status(204).end());

// Documentación Swagger UI
const theme = new SwaggerTheme();
app.use('/swagger-raw', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    customCss: theme.getBuffer('feeling-blue'),
    customSiteTitle: 'CineAPI - Documentación',
    customCssUrl: 'https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.18.2/swagger-ui.min.css',
    customJs: [
        'https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.18.2/swagger-ui-bundle.min.js',
        'https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.18.2/swagger-ui-standalone-preset.min.js'
    ]
}));

// Documentación interactiva Scalar (cargada con import() dinámico para Vercel)
app.use('/scalar-raw', async (req, res, next) => {
    try {
        const { apiReference } = await import('@scalar/express-api-reference');
        return apiReference({
            spec: { url: '/api-spec' },
            theme: 'saturn',
        })(req, res, next);
    } catch (err) {
        next(err);
    }
});

app.get('/api-spec', (req, res) => {
    res.json(swaggerSpec);
});

app.get('/api-docs', (req, res) => {
    res.render('visor', { titulo: 'Swagger UI - CineAPI', iframeSrc: '/swagger-raw' });
});

app.get('/docs-scalar', (req, res) => {
    res.render('visor', { titulo: 'Scalar - CineAPI', iframeSrc: '/scalar-raw' });
});

app.get('/openapi', (req, res) => {
    res.render('openapi', { specJson: JSON.stringify(swaggerSpec, null, 2) });
});

// Middlewares globales
app.use(express.json());
app.use(morgan('dev'));

// Configuración de vistas Pug
app.set('view engine', 'pug');
app.set('views', path.join(__dirname, 'views'));

// Validación Joi para login
const loginSchema = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required()
});

// Rutas públicas
app.get('/', (req, res) => {
    res.render('index', { titulo: 'Consola de pruebas' });
});

app.get('/login', (req, res) => {
    res.render('login');
});

app.get('/peliculas/vista', async (req, res, next) => {
    try {
        const { rows } = await db.query('SELECT * FROM peliculas ORDER BY id ASC');
        const peliculas = rows.map(fila => ({
            ...fila,
            año: fila.anio
        }));
        res.render('peliculas', { titulo: 'Listado de películas', peliculas });
    } catch (err) {
        next(err);
    }
});

app.get('/errores', (req, res) => {
    res.render('errores', { titulo: 'Documentación de errores' });
});

// Verificación de credenciales y entrega de API Key
app.post('/login', validarJoi(loginSchema), (req, res) => {
    const { email, password } = req.body;
    if (email === 'karely@api.com' && password === 'karely123') {
        return res.status(200).json({
            mensaje: 'Inicio de sesión exitoso',
            apiKey: process.env.API_KEY || 'Karely123'
        });
    }
    return res.status(401).json({ error: 'Credenciales incorrectas' });
});

// Middleware de seguridad por API Key
app.use(validarApiKey);

// Rutas privadas de películas conectadas a PostgreSQL
const routerPeliculas = require('./routers/routerPeliculas')();
app.use('/peliculas', routerPeliculas);

// Manejador central de errores
app.use(manejarError);

// Arranque HTTPS solo en entorno local
if (require.main === module) {
    const httpsOptions = {
        key: fs.readFileSync(path.join(__dirname, 'certs', 'server.key')),
        cert: fs.readFileSync(path.join(__dirname, 'certs', 'server.crt'))
    };

    https.createServer(httpsOptions, app).listen(PORT, () => {
        console.log(`Servidor HTTPS escuchando en https://localhost:${PORT}`);
    });
}

module.exports = app;