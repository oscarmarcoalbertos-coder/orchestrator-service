const crypto = require('crypto');

// Configuración leída del .env
const ACQUISITION_URL = process.env.ACQUISITION_URL;
const PREDICTION_URL = process.env.PREDICTION_URL;

// Tiempo máximo de espera para cada microservicio (ms)
const TIMEOUT_MS = 10000;

// Crear un error con un código para que el controlador elija el estado HTTP
function crearError(code, message) {
    const error = new Error(message);
    error.code = code;
    return error;
}

// Hacer un POST con JSON y devolver la respuesta ya convertida a objeto
async function postJson(url, body, nombreServicio) {

    let response;

    try {
        response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(TIMEOUT_MS)
        });
    } catch (error) {
        // El servicio no ha respondido a tiempo
        if (error.name === 'TimeoutError') {
            throw crearError('UPSTREAM_TIMEOUT', `${nombreServicio} no ha respondido a tiempo`);
        }
        // El servicio no está disponible (apagado, URL incorrecta...)
        throw crearError('UPSTREAM_UNAVAILABLE', `${nombreServicio} no está disponible`);
    }

    // Leer el cuerpo de la respuesta (puede no ser JSON si hay un error)
    const data = await response.json().catch(() => null);

    if (!response.ok) {
        throw crearError(
            'UPSTREAM_ERROR',
            `${nombreServicio} respondió con estado ${response.status}`
        );
    }

    return data;
}

// Ejecutar el flujo completo: adquisición y predicción
async function execute() {

    // Identificador para seguir esta ejecución en los logs de todos los servicios
    const correlationId = crypto.randomUUID();
    console.log(`[${correlationId}] Inicio de la ejecución`);

    // 1: Llamar a POST /samples del acquisition-service
    const sample = await postJson(ACQUISITION_URL, {}, 'acquisition-service');
    console.log(`[${correlationId}] Muestra obtenida:`, sample);

    if (!sample || !sample.dataId || !Array.isArray(sample.features)) {
        throw crearError('UPSTREAM_ERROR', 'Respuesta inválida de acquisition-service');
    }

    // 2: Llamar a POST /predictions del prediction-service
    const prediction = await postJson(PREDICTION_URL, {
        features: sample.features,
        meta: {
            dataId: sample.dataId,
            source: 'orchestrator',
            correlationId: correlationId
        }
    }, 'prediction-service');
    console.log(`[${correlationId}] Predicción obtenida:`, prediction);

    if (!prediction || !prediction.predictionId) {
        throw crearError('UPSTREAM_ERROR', 'Respuesta inválida de prediction-service');
    }

    // 3: Devolver el resultado según el contrato
    return {
        dataId: sample.dataId,
        predictionId: prediction.predictionId,
        prediction: prediction.prediction,
        timestamp: prediction.timestamp
    };
}

module.exports = {
    execute
};