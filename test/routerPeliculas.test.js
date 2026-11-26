require('dotenv').config();
const fs = require('fs');
const path = require('path');
const request = require('supertest');
const { expect } = require('chai');
const app = require('../src/index');

describe('Pruebas unitarias y de integración - Router Películas', () => {
    const API_KEY = process.env.API_KEY || 'Karely123';

    // --- SEGURIDAD ---
    describe('Autenticación por API Key', () => {
        it('Debe devolver 401 si no se envía x-api-key', async () => {
            const res = await request(app).get('/peliculas');
            expect(res.status).to.equal(401);
            expect(res.body.error).to.be.true;
        });

        it('Debe devolver 403 si la x-api-key es inválida', async () => {
            const res = await request(app)
                .get('/peliculas')
                .set('x-api-key', 'CLAVE_INCORRECTA');
            expect(res.status).to.equal(403);
            expect(res.body.error).to.be.true;
        });
    });

    // --- GET /peliculas ---
    describe('GET /peliculas', () => {
        it('Debe listar todas las películas con estructura HAL', async () => {
            const res = await request(app)
                .get('/peliculas')
                .set('x-api-key', API_KEY);

            expect(res.status).to.equal(200);
            expect(res.body.peliculas).to.be.an('array');
            expect(res.body.total).to.equal(res.body.peliculas.length);
            expect(res.body._links.self.href).to.equal('/peliculas');
        });

        it('Debe filtrar películas por género usando query param ?genero=', async () => {
            const res = await request(app)
                .get('/peliculas')
                .query({ genero: 'Animacion' })
                .set('x-api-key', API_KEY);

            expect(res.status).to.equal(200);
            expect(res.body.peliculas).to.be.an('array');
            expect(res.body.peliculas.length).to.be.at.least(1);
        });
    });

    // --- GET /peliculas/:id ---
    describe('GET /peliculas/:id', () => {
        it('Debe devolver 200 y la película con enlaces HAL si existe', async () => {
            const res = await request(app)
                .get('/peliculas/8')
                .set('x-api-key', API_KEY);

            expect(res.status).to.equal(200);
            expect(res.body.titulo).to.equal('Coco');
            expect(res.body._links.self.href).to.equal('/peliculas/8');
            expect(res.body._links.peliculas.href).to.equal('/peliculas');
        });

        it('Debe devolver 400 si el ID no es numérico', async () => {
            const res = await request(app)
                .get('/peliculas/abc')
                .set('x-api-key', API_KEY);

            expect(res.status).to.equal(400);
            expect(res.body.error).to.be.true;
        });

        it('Debe devolver 404 si la película no existe', async () => {
            const res = await request(app)
                .get('/peliculas/999')
                .set('x-api-key', API_KEY);

            expect(res.status).to.equal(404);
            expect(res.body.error).to.be.true;
        });
    });

    // --- POST /peliculas ---
    describe('POST /peliculas', () => {
        it('Debe crear una nueva película y devolver 201', async () => {
            const nueva = {
                titulo: 'El viaje de Chihiro',
                genero: 'Animación / Fantasía',
                año: 2001,
                duracion: 125,
                foto: 'chihiro.jpg'
            };

            const res = await request(app)
                .post('/peliculas')
                .set('x-api-key', API_KEY)
                .send(nueva);

            expect(res.status).to.equal(201);
            expect(res.body.titulo).to.equal('El viaje de Chihiro');
            expect(res.body._links.self.href).to.equal(`/peliculas/${res.body.id}`);
        });

        it('Debe devolver 400 si faltan campos obligatorios (validación Joi)', async () => {
            const incompleta = { titulo: 'Película sin datos' };

            const res = await request(app)
                .post('/peliculas')
                .set('x-api-key', API_KEY)
                .send(incompleta);

            expect(res.status).to.equal(400);
            expect(res.body.error).to.equal('Datos de entrada inválidos');
        });
    });

    // --- PUT /peliculas/:id ---
    describe('PUT /peliculas/:id', () => {
        it('Debe actualizar una película existente y devolver 200', async () => {
            const actualizada = {
                titulo: 'Coco (Edición Especial)',
                genero: 'Animación / Fantasía',
                año: 2017,
                duracion: 105,
                foto: 'coco.jpeg'
            };

            const res = await request(app)
                .put('/peliculas/8')
                .set('x-api-key', API_KEY)
                .send(actualizada);

            expect(res.status).to.equal(200);
            expect(res.body.titulo).to.equal('Coco (Edición Especial)');
        });

        it('Debe devolver 404 si se intenta actualizar un ID inexistente', async () => {
            const res = await request(app)
                .put('/peliculas/999')
                .set('x-api-key', API_KEY)
                .send({
                    titulo: 'Inexistente',
                    genero: 'Drama',
                    año: 2020,
                    duracion: 100
                });

            expect(res.status).to.equal(404);
        });
    });

    // --- DELETE /peliculas/:id ---
    describe('DELETE /peliculas/:id', () => {
        it('Debe eliminar una película existente y devolver 200', async () => {
            const res = await request(app)
                .delete('/peliculas/8')
                .set('x-api-key', API_KEY);

            expect(res.status).to.equal(200);
            expect(res.body.pelicula.id).to.equal(8);

            // Verificamos que al consultarla de nuevo ya devuelva 404
            const consulta = await request(app)
                .get('/peliculas/8')
                .set('x-api-key', API_KEY);
            expect(consulta.status).to.equal(404);
        });

        it('Debe devolver 404 al intentar eliminar un ID que no existe', async () => {
            const res = await request(app)
                .delete('/peliculas/999')
                .set('x-api-key', API_KEY);

            expect(res.status).to.equal(404);
        });
    });

    // --- POST /peliculas/archivo ---
    describe('POST /peliculas/archivo', () => {
        const nombreArchivoTest = 'prueba-mocha.txt';
        const rutaArchivoGuardado = path.join(__dirname, '../src/routers/files', nombreArchivoTest);

        after(() => {
            if (fs.existsSync(rutaArchivoGuardado)) {
                fs.unlinkSync(rutaArchivoGuardado);
            }
        });

        it('Debe subir un archivo correctamente y devolver 200', async () => {
            const res = await request(app)
                .post('/peliculas/archivo')
                .set('x-api-key', API_KEY)
                .attach('archivo', Buffer.from('contenido de prueba'), nombreArchivoTest);

            expect(res.status).to.equal(200);
            expect(res.body.archivo).to.equal(nombreArchivoTest);
        });

        it('Debe devolver 400 si no se adjunta ningún archivo', async () => {
            const res = await request(app)
                .post('/peliculas/archivo')
                .set('x-api-key', API_KEY);

            expect(res.status).to.equal(400);
            expect(res.body.error).to.be.true;
        });
    });
});