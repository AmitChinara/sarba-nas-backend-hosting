const healthCheck = (req, res) => {
    try {
        res.status(200).json({
            status: 'healthy'
        });
    } catch (error) {
        res.status(500).json({
            status: 'unhealthy',
            error: error.message
        });
    }
};

module.exports = {
    healthCheck
};