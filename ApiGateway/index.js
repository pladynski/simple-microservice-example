const express = require('express')
const cors = require('cors')
const { GraftConfig, QuoteService } = require('@graft/pypi-quote-service_1cp566')
const app = express()

// Get the quotes api from the environment(refer docker-compose.yml)
const QUOTES_API_GATEWAY = process.env.QUOTES_API

// Call the quote service through its graft (Graftcode Gateway WebSocket, e.g. ws://localhost:5000/ws)
GraftConfig.host = QUOTES_API_GATEWAY
GraftConfig.stateless = true

// Use CORS to prevent Cross-Origin Requets issue
app.use(cors())

// Get the status of the API
app.get('/api/status', (req, res) => {
    return res.json({status: 'ok'})
})

// Returns a random quote from the quote api
app.get('/api/randomquote',async (req, res) => {
    try {
        const quote = await QuoteService.quote()
        return res.json({
            time: Date.now(),
            quote: {quote: quote.quote, by: quote.by}
        })
    } catch (error) {
        console.log(error)
        res.status(500)
        return res.json({
            message: "Internal server error",
        })
    }
    
})

// Handle any unknown route
app.get('*', (req, res) => {
    res.status(404)
    return res.json({
        message: 'Resource not found'
    })
});

// starts the app
app.listen(3000, () => {
    console.log('API Gateway is listening on port 3000!')
})
