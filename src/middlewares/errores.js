const winston = require('winston');
const fs = require('fs');
const path = require('path');

const esVercel = Boolean(process.env.VERCEL);
const transports = [new winston.transports.Console()];

if (!esVercel) {
    const carpetaLogs = path.join(__dirname, '..', 'logs');
    if (!fs.existsSync(carpetaLogs)) {
        fs.mkdirSync(carpetaLogs, { recursive: true });
    }
    transports.push(
        new winston.transports.File({
            filename: path.join(carpetaLogs, 'errores.txt')
        })
    );
}

const logger = winston.createLogger({
    level: 'error',
    format: winston.format.combine(
        winston.format.timestamp({
            format: 'YYYY-MM-DD HH:mm:ss'
        }),
        winston.format.printf(({ timestamp, level, message }) => {
            return `${timestamp} | ${level.toUpperCase()} | ${message}`;
        })
    ),
    transports
});

const manejarError = (err, req, res, next) => {
    const status = err.status || 500;
    let mensaje = err.message || 'Ocurrió un error en el servidor.';

    if (status >= 500) {
        mensaje = 'Ocurrió un error interno en el servidor.';
    }

    const usuario = req.ip;
    const metodo = req.method;
    const ruta = req.originalUrl;

    logger.error(
        `Usuario: ${usuario} | ${metodo} ${ruta} | Error ${status} | ${err.message}`
    );

    res.status(status).json({
        error: true,
        status: status,
        mensaje: mensaje
    });
};

module.exports = manejarError;