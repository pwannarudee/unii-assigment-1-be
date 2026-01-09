const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');

router.get('/', (req, res) => {
    res.send('API is running');
});

router.get('/report', reportController.getReport);

module.exports = router;