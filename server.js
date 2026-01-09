const express = require('express');
const morgan = require('morgan');
const cors = require('cors');
const bodyParser = require('body-parser');
const { readdirSync } = require('fs');
const path = require('path');

const app = express();
const port = 3000;

// Enable CORS for all origins (or configure below)
app.use(cors({
  origin: ['http://localhost:3001','http://localhost:3000'], 
  credentials: true,
}));

// Middleware
app.use(express.json());
app.use(morgan('dev'));
app.use(bodyParser.urlencoded({ extended: true }));

// Load all routes dynamically
readdirSync(path.join(__dirname, 'src/routes')).map((r) => {
    app.use('/api', require(`./src/routes/${r}`));
})

// Start the server
app.listen(port, () => {
  console.log(`Service is running on http://localhost:${port}`);
});

module.exports = app;