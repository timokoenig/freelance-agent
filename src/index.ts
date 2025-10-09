import 'dotenv/config'

import express from 'express'
import { RequestBody, requestBodySchema } from './types'
import { processApplication } from './process-application'

const app = express()
const PORT = process.env.PORT || 3000

app.use(express.json())

app.post('/execute', async (req, res) => {
    try {
        const body: RequestBody = await requestBodySchema.validate(req.body)
        const result = await processApplication(body)
        res.status(200).json(result)
    } catch (error) {
        console.error('Error in /execute:', error)
        res.status(500).json({ error: 'Internal Server Error' })
    }
})

app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`)
})
