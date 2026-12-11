const orchestratorService = require('../services/orchestrator.service');

function health(req, res) {
    res.status(200).json({
        status: 'ok',
        service: 'orchestrator-service'
    });
}

async function createExecution(req, res) {
    try {
        const result = await orchestratorService.execute();

        res.status(200).json(result);

    } catch (error) {

        console.error(error.message);

        // Un microservicio ha tardado demasiado
        if (error.code === 'UPSTREAM_TIMEOUT') {
            return res.status(504).json({
                message: error.message
            });
        }

        // Un microservicio ha fallado o no está disponible
        if (error.code === 'UPSTREAM_ERROR' || error.code === 'UPSTREAM_UNAVAILABLE') {
            return res.status(502).json({
                message: error.message
            });
        }

        res.status(500).json({
            message: 'Internal server error'
        });
    }
}

module.exports = {
    health,
    createExecution
};