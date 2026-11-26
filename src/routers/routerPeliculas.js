const express = require('express');
const path = require('path');
const multer = require('multer');
const halson = require('halson');
const Joi = require('joi');
const validarJoi = require('../middlewares/validarJoi');
const db = require('../db');

const router = express.Router();

const os = require('os');

// Configuración de Multer compatible con local y Vercel (/tmp)
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const dest = process.env.VERCEL
            ? os.tmpdir()
            : path.join(__dirname, 'files');
        cb(null, dest);
    },
    filename: (req, file, cb) => {
        cb(null, file.originalname);
    }
});

const upload = multer({ storage: storage });

// Esquema de validación Joi para crear/actualizar películas
const peliculaSchema = Joi.object({
    titulo: Joi.string().min(1).max(150).required(),
    genero: Joi.string().min(2).max(100).required(),
    año: Joi.number().integer().min(1888).max(2030).required(),
    duracion: Joi.number().integer().min(1).max(600).required(),
    foto: Joi.string().default('default.jpg')
});

module.exports = () => {
    // Middleware para validar que el ID sea numérico
    const validarId = (req, res, next) => {
        const id = req.params.id;
        if (isNaN(id)) {
            const error = new Error('El ID proporcionado debe ser un número válido.');
            error.status = 400;
            return next(error);
        }
        next();
    };

    // Helper para mapear fila de PostgreSQL (anio -> año) y envolver con enlaces HAL
    const formatearPeliculaHAL = (fila) => {
        const pelicula = {
            id: fila.id,
            titulo: fila.titulo,
            genero: fila.genero,
            año: fila.anio,
            duracion: fila.duracion,
            foto: fila.foto
        };

        return halson(pelicula)
            .addLink('self', `/peliculas/${pelicula.id}`)
            .addLink('peliculas', '/peliculas');
    };

    /**
     * @openapi
     * /peliculas:
     *   get:
     *     summary: Obtener el listado completo de películas
     *     tags:
     *       - Películas
     *     description: |
     *       Devuelve el catálogo completo de películas con enlaces HAL. Permite filtrar opcionalmente por género (insensible a mayúsculas y acentos).
     *
     *       #### Ejemplo con cURL
     *       ```bash
     *       curl -k -X GET "https://localhost:3000/peliculas?genero=Romance" \
     *         -H "x-api-key: Karely123"
     *       ```
     *
     *       #### Ejemplo con JavaScript (Fetch)
     *       ```javascript
     *       fetch('https://localhost:3000/peliculas', {
     *           headers: { 'x-api-key': 'Karely123' }
     *       })
     *       .then(res => res.json())
     *       .then(console.log);
     *       ```
     *     parameters:
     *       - in: query
     *         name: genero
     *         required: false
     *         description: Filtrar películas por coincidencia de género (ej. Romance, Animación)
     *         schema:
     *           type: string
     *           example: Romance
     *     responses:
     *       200:
     *         description: Lista de películas obtenida correctamente con enlaces HAL
     *         content:
     *           application/json:
     *             schema:
     *               type: object
     *               properties:
     *                 total:
     *                   type: integer
     *                   example: 8
     *                 peliculas:
     *                   type: array
     *                   items:
     *                     type: object
     *                     properties:
     *                       id:
     *                         type: integer
     *                         example: 1
     *                       titulo:
     *                         type: string
     *                         example: 10 cosas que odio de ti
     *                       genero:
     *                         type: string
     *                         example: Comedia romántica
     *                       año:
     *                         type: integer
     *                         example: 1999
     *                       duracion:
     *                         type: integer
     *                         example: 97
     *                       foto:
     *                         type: string
     *                         example: 10cosas.jpg
     *                 _links:
     *                   type: object
     *                   properties:
     *                     self:
     *                       type: object
     *                       properties:
     *                         href:
     *                           type: string
     *                           example: /peliculas
     *       401:
     *         description: API Key no proporcionada
     *       403:
     *         description: API Key no válida
     */
    router.get('/', async (req, res, next) => {
        try {
            const { genero } = req.query;
            const { rows } = await db.query('SELECT * FROM peliculas ORDER BY id ASC');
            let resultado = rows;

            if (genero) {
                const normalizar = (str) =>
                    str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

                resultado = rows.filter(p =>
                    normalizar(p.genero).includes(normalizar(genero))
                );
            }

            const respuesta = halson({
                total: resultado.length,
                peliculas: resultado.map(formatearPeliculaHAL)
            }).addLink('self', '/peliculas');

            res.json(respuesta);
        } catch (err) {
            next(err);
        }
    });

    /**
     * @openapi
     * /peliculas:
     *   post:
     *     summary: Registrar una nueva película
     *     tags:
     *       - Películas
     *     description: |
     *       Agrega una nueva película al catálogo validando los campos con Joi y devuelve el recurso creado con enlaces HAL.
     *
     *       #### Ejemplo con cURL
     *       ```bash
     *       curl -k -X POST "https://localhost:3000/peliculas" \
     *         -H "Content-Type: application/json" \
     *         -H "x-api-key: Karely123" \
     *         -d '{"titulo":"El viaje de Chihiro","genero":"Animación / Fantasía","año":2001,"duracion":125,"foto":"chihiro.jpg"}'
     *       ```
     *
     *       #### Ejemplo con JavaScript (Fetch)
     *       ```javascript
     *       fetch('https://localhost:3000/peliculas', {
     *           method: 'POST',
     *           headers: {
     *               'Content-Type': 'application/json',
     *               'x-api-key': 'Karely123'
     *           },
     *           body: JSON.stringify({
     *               titulo: 'El viaje de Chihiro',
     *               genero: 'Animación / Fantasía',
     *               año: 2001,
     *               duracion: 125,
     *               foto: 'chihiro.jpg'
     *           })
     *       })
     *       .then(res => res.json())
     *       .then(console.log);
     *       ```
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             type: object
     *             required:
     *               - titulo
     *               - genero
     *               - año
     *               - duracion
     *             properties:
     *               titulo:
     *                 type: string
     *                 example: El viaje de Chihiro
     *               genero:
     *                 type: string
     *                 example: Animación / Fantasía
     *               año:
     *                 type: integer
     *                 example: 2001
     *               duracion:
     *                 type: integer
     *                 example: 125
     *               foto:
     *                 type: string
     *                 example: chihiro.jpg
     *     responses:
     *       201:
     *         description: Película creada exitosamente, con enlaces HAL
     *         content:
     *           application/json:
     *             schema:
     *               type: object
     *               properties:
     *                 id:
     *                   type: integer
     *                   example: 9
     *                 titulo:
     *                   type: string
     *                   example: El viaje de Chihiro
     *                 genero:
     *                   type: string
     *                   example: Animación / Fantasía
     *                 año:
     *                   type: integer
     *                   example: 2001
     *                 duracion:
     *                   type: integer
     *                   example: 125
     *                 foto:
     *                   type: string
     *                   example: chihiro.jpg
     *                 _links:
     *                   type: object
     *                   properties:
     *                     self:
     *                       type: object
     *                       properties:
     *                         href:
     *                           type: string
     *                           example: /peliculas/9
     *                     peliculas:
     *                       type: object
     *                       properties:
     *                         href:
     *                           type: string
     *                           example: /peliculas
     *       400:
     *         description: Datos de entrada inválidos según la validación de Joi
     *       401:
     *         description: API Key no proporcionada
     *       403:
     *         description: API Key no válida
     */
    router.post('/', validarJoi(peliculaSchema), async (req, res, next) => {
        try {
            const { titulo, genero, año, duracion, foto } = req.body;
            const query = `
                INSERT INTO peliculas (titulo, genero, anio, duracion, foto)
                VALUES ($1, $2, $3, $4, $5)
                RETURNING *
            `;
            const values = [titulo, genero, año, duracion, foto || 'default.jpg'];
            const { rows } = await db.query(query, values);

            res.status(201).json(formatearPeliculaHAL(rows[0]));
        } catch (err) {
            next(err);
        }
    });

    /**
     * @openapi
     * /peliculas/archivo:
     *   post:
     *     summary: Subir un archivo de película
     *     tags:
     *       - Archivos
     *     description: |
     *       Permite subir un archivo de imagen o documento asociado al servidor de películas.
     *       
     *       #### **Ejemplo con cURL**
     *       ```bash
     *       curl -k -X POST "https://localhost:3000/peliculas/archivo" \
     *         -H "x-api-key: Karely123" \
     *         -F "archivo=@/ruta/a/tu/imagen.jpg"
     *       ```
     *       
     *       #### **Ejemplo con JavaScript (FormData)**
     *       ```javascript
     *       const formData = new FormData();
     *       formData.append('archivo', fileInput.files[0]);
     *       
     *       fetch('https://localhost:3000/peliculas/archivo', {
     *           method: 'POST',
     *           headers: { 'x-api-key': 'Karely123' },
     *           body: formData
     *       })
     *       .then(res => res.json())
     *       .then(data => console.log(data));
     *       ```
     *     requestBody:
     *       required: true
     *       content:
     *         multipart/form-data:
     *           schema:
     *             type: object
     *             properties:
     *               archivo:
     *                 type: string
     *                 format: binary
     *                 description: Archivo que se enviará al servidor (campo "archivo")
     *     responses:
     *       200:
     *         description: Archivo cargado correctamente
     *         content:
     *           application/json:
     *             schema:
     *               type: object
     *               properties:
     *                 mensaje:
     *                   type: string
     *                   example: "Archivo recibido correctamente"
     *                 archivo:
     *                   type: string
     *                   example: "BarbieMMP.jpg"
     *                 url:
     *                   type: string
     *                   example: "/files/BarbieMMP.jpg"
     *       400:
     *         description: No se envió ningún archivo en la petición
     *       401:
     *         description: API Key inválida o no proporcionada
     */
    router.post('/archivo', upload.single('archivo'), (req, res, next) => {
        if (!req.file) {
            const error = new Error('No se recibió ningún archivo.');
            error.status = 400;
            return next(error);
        }

        res.json({
            mensaje: 'Archivo recibido correctamente',
            archivo: req.file.originalname,
            url: `/files/${req.file.originalname}`
        });
    });

    /**
     * @openapi
     * /peliculas/pelicula/{pelicula}:
     *   get:
     *     summary: Consultar una película por nombre
     *     tags:
     *       - Películas
     *     description: |
     *       Devuelve un mensaje con el nombre de película recibido.
     *       
     *       #### Ejemplo con cURL
     *       ```bash
     *       curl -k -X GET "https://localhost:3000/peliculas/pelicula/Coco" -H "x-api-key: Karely123"
     *       ```
     *       
     *       #### Ejemplo con JavaScript (Fetch)
     *       ```javascript
     *       fetch('https://localhost:3000/peliculas/pelicula/Coco', {
     *           headers: { 'x-api-key': 'Karely123' }
     *       })
     *       .then(res => res.text())
     *       .then(console.log);
     *       ```
     *     parameters:
     *       - in: path
     *         name: pelicula
     *         required: true
     *         description: Nombre o título de la película
     *         schema:
     *           type: string
     *     responses:
     *       200:
     *         description: Película recibida correctamente
     *       401:
     *         description: API Key inválida o faltante
     */
    router.get('/pelicula/:pelicula', (req, res) => {
        const pelicula = req.params.pelicula;
        res.send(`Película recibida: ${pelicula}`);
    });

    /**
     * @openapi
     * /peliculas/{id}:
     *   get:
     *     summary: Consultar una película por ID
     *     tags:
     *       - Películas
     *     description: |
     *       Busca una película por su identificador y devuelve sus datos junto con enlaces HAL.
     *
     *       #### Ejemplo con cURL
     *       ```bash
     *       curl -k -X GET "https://localhost:3000/peliculas/8" \
     *         -H "x-api-key: Karely123"
     *       ```
     *
     *       #### Ejemplo con JavaScript (Fetch)
     *       ```javascript
     *       fetch('https://localhost:3000/peliculas/8', {
     *           headers: { 'x-api-key': 'Karely123' }
     *       })
     *       .then(res => res.json())
     *       .then(console.log);
     *       ```
     *     parameters:
     *       - in: path
     *         name: id
     *         required: true
     *         description: Identificador numérico de la película
     *         schema:
     *           type: integer
     *           example: 8
     *     responses:
     *       200:
     *         description: Película encontrada, con enlaces HAL
     *         content:
     *           application/json:
     *             schema:
     *               type: object
     *               properties:
     *                 id:
     *                   type: integer
     *                   example: 8
     *                 titulo:
     *                   type: string
     *                   example: Coco
     *                 genero:
     *                   type: string
     *                   example: Animación / Fantasía
     *                 año:
     *                   type: integer
     *                   example: 2017
     *                 duracion:
     *                   type: integer
     *                   example: 105
     *                 foto:
     *                   type: string
     *                   example: coco.jpeg
     *                 _links:
     *                   type: object
     *                   properties:
     *                     self:
     *                       type: object
     *                       properties:
     *                         href:
     *                           type: string
     *                           example: /peliculas/8
     *                     peliculas:
     *                       type: object
     *                       properties:
     *                         href:
     *                           type: string
     *                           example: /peliculas
     *       400:
     *         description: El ID proporcionado no es válido
     *         content:
     *           application/json:
     *             schema:
     *               type: object
     *               properties:
     *                 error:
     *                   type: boolean
     *                   example: true
     *                 status:
     *                   type: integer
     *                   example: 400
     *                 mensaje:
     *                   type: string
     *                   example: El ID proporcionado debe ser un número válido.
     *       401:
     *         description: API Key no proporcionada
     *       403:
     *         description: API Key no válida
     *       404:
     *         description: No se encontró una película con ese ID
     *         content:
     *           application/json:
     *             schema:
     *               type: object
     *               properties:
     *                 error:
     *                   type: boolean
     *                   example: true
     *                 status:
     *                   type: integer
     *                   example: 404
     *                 mensaje:
     *                   type: string
     *                   example: Película no encontrada.
     */
    router.get('/:id', validarId, async (req, res, next) => {
        try {
            const id = parseInt(req.params.id);
            const { rows } = await db.query('SELECT * FROM peliculas WHERE id = $1', [id]);

            if (rows.length === 0) {
                const error = new Error('Película no encontrada.');
                error.status = 404;
                return next(error);
            }

            res.json(formatearPeliculaHAL(rows[0]));
        } catch (err) {
            next(err);
        }
    });

    /**
     * @openapi
     * /peliculas/{id}:
     *   put:
     *     summary: Actualizar una película existente por ID
     *     tags:
     *       - Películas
     *     description: |
     *       Reemplaza los datos de una película existente identificada por su ID y devuelve el recurso actualizado con enlaces HAL.
     *
     *       #### Ejemplo con cURL
     *       ```bash
     *       curl -k -X PUT "https://localhost:3000/peliculas/8" \
     *         -H "Content-Type: application/json" \
     *         -H "x-api-key: Karely123" \
     *         -d '{"titulo":"Coco (Edición Especial)","genero":"Animación / Fantasía","año":2017,"duracion":105,"foto":"coco.jpeg"}'
     *       ```
     *
     *       #### Ejemplo con JavaScript (Fetch)
     *       ```javascript
     *       fetch('https://localhost:3000/peliculas/8', {
     *           method: 'PUT',
     *           headers: {
     *               'Content-Type': 'application/json',
     *               'x-api-key': 'Karely123'
     *           },
     *           body: JSON.stringify({
     *               titulo: 'Coco (Edición Especial)',
     *               genero: 'Animación / Fantasía',
     *               año: 2017,
     *               duracion: 105,
     *               foto: 'coco.jpeg'
     *           })
     *       })
     *       .then(res => res.json())
     *       .then(console.log);
     *       ```
     *     parameters:
     *       - in: path
     *         name: id
     *         required: true
     *         description: Identificador numérico de la película a actualizar
     *         schema:
     *           type: integer
     *           example: 8
     *     requestBody:
     *       required: true
     *       content:
     *         application/json:
     *           schema:
     *             type: object
     *             required:
     *               - titulo
     *               - genero
     *               - año
     *               - duracion
     *             properties:
     *               titulo:
     *                 type: string
     *                 example: Coco (Edición Especial)
     *               genero:
     *                 type: string
     *                 example: Animación / Fantasía
     *               año:
     *                 type: integer
     *                 example: 2017
     *               duracion:
     *                 type: integer
     *                 example: 105
     *               foto:
     *                 type: string
     *                 example: coco.jpeg
     *     responses:
     *       200:
     *         description: Película actualizada correctamente, con enlaces HAL
     *       400:
     *         description: El ID proporcionado no es válido o los datos fallaron la validación Joi
     *       401:
     *         description: API Key no proporcionada
     *       403:
     *         description: API Key no válida
     *       404:
     *         description: No se encontró una película con ese ID
     */
    router.put('/:id', validarId, validarJoi(peliculaSchema), async (req, res, next) => {
        try {
            const id = parseInt(req.params.id);
            const { titulo, genero, año, duracion, foto } = req.body;

            const query = `
                UPDATE peliculas
                SET titulo = $1, genero = $2, anio = $3, duracion = $4, foto = COALESCE($5, foto)
                WHERE id = $6
                RETURNING *
            `;
            const values = [titulo, genero, año, duracion, foto || null, id];
            const { rows } = await db.query(query, values);

            if (rows.length === 0) {
                const error = new Error('Película no encontrada.');
                error.status = 404;
                return next(error);
            }

            res.json(formatearPeliculaHAL(rows[0]));
        } catch (err) {
            next(err);
        }
    });

    /**
     * @openapi
     * /peliculas/{id}:
     *   delete:
     *     summary: Eliminar una película por ID
     *     tags:
     *       - Películas
     *     description: |
     *       Elimina una película del catálogo a partir de su identificador numérico.
     *
     *       #### Ejemplo con cURL
     *       ```bash
     *       curl -k -X DELETE "https://localhost:3000/peliculas/8" \
     *         -H "x-api-key: Karely123"
     *       ```
     *
     *       #### Ejemplo con JavaScript (Fetch)
     *       ```javascript
     *       fetch('https://localhost:3000/peliculas/8', {
     *           method: 'DELETE',
     *           headers: { 'x-api-key': 'Karely123' }
     *       })
     *       .then(res => res.json())
     *       .then(console.log);
     *       ```
     *     parameters:
     *       - in: path
     *         name: id
     *         required: true
     *         description: Identificador numérico de la película a eliminar
     *         schema:
     *           type: integer
     *           example: 8
     *     responses:
     *       200:
     *         description: Película eliminada correctamente
     *         content:
     *           application/json:
     *             schema:
     *               type: object
     *               properties:
     *                 mensaje:
     *                   type: string
     *                   example: Película eliminada correctamente.
     *                 pelicula:
     *                   type: object
     *                   properties:
     *                     id:
     *                       type: integer
     *                       example: 8
     *                     titulo:
     *                       type: string
     *                       example: Coco
     *       400:
     *         description: El ID proporcionado no es válido
     *         content:
     *           application/json:
     *             schema:
     *               type: object
     *               properties:
     *                 error:
     *                   type: boolean
     *                   example: true
     *                 status:
     *                   type: integer
     *                   example: 400
     *                 mensaje:
     *                   type: string
     *                   example: El ID proporcionado debe ser un número válido.
     *       401:
     *         description: API Key no proporcionada
     *       403:
     *         description: API Key no válida
     *       404:
     *         description: No se encontró una película con ese ID
     */
    router.delete('/:id', validarId, async (req, res, next) => {
        try {
            const id = parseInt(req.params.id);
            const { rows } = await db.query(
                'DELETE FROM peliculas WHERE id = $1 RETURNING *',
                [id]
            );

            if (rows.length === 0) {
                const error = new Error('Película no encontrada.');
                error.status = 404;
                return next(error);
            }

            const eliminada = {
                id: rows[0].id,
                titulo: rows[0].titulo,
                genero: rows[0].genero,
                año: rows[0].anio,
                duracion: rows[0].duracion,
                foto: rows[0].foto
            };

            res.json({
                mensaje: 'Película eliminada correctamente.',
                pelicula: eliminada
            });
        } catch (err) {
            next(err);
        }
    });

    return router;
};