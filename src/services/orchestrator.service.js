// Ejecutar el flujo completo: adquisición y predicción
async function execute() {

    // TODO 1: Llamar a POST /samples del acquisition-service.
    // TODO 2: Llamar a POST /predictions del prediction-service
    //         con las features y meta.dataId.
    // TODO 3: Devolver { dataId, predictionId, prediction, timestamp }.

    const error = new Error('Orchestrator service is not implemented');
    error.code = 'NOT_IMPLEMENTED';
    throw error;
}

module.exports = {
    execute
};