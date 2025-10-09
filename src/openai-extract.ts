import OpenAI from 'openai'
import { truncate } from './helper'
import { jobDescriptionSchema } from './types'

export async function openaiExtract(
    client: OpenAI,
    url: string,
    markdown: string,
    knownEmail?: string,
    knownApplyUrl?: string
) {
    const system = `You are a careful extractor for German/English job or project listings.
Return ONLY JSON. If a field is not explicitly present, use null. Do not invent emails or rates.
`

    const user = `
SOURCE_URL: ${url}
KNOWN_EMAIL: ${knownEmail ?? 'null'}
KNOWN_APPLY_URL: ${knownApplyUrl ?? 'null'}

CLEANED_MARKDOWN:
"""
${truncate(markdown)}
"""

Extract these fields as JSON with keys:
- title (string|null)
- company (string|null)
- location (string|null)
- remote (boolean|null)
- contractType (string|null)
- duration (string|null)
- skills (string[]; deduplicate; keep 3-10 items max)
- rateText (string|null) e.g. "85-95 €/h"
- summary (string|null) short 2-3 sentences
`

    const response = await client.responses.create({
        model: process.env.OPENAI_MODEL ?? 'gpt-4o-mini',
        input: [
            { role: 'system', content: system },
            { role: 'user', content: user }
        ],
        text: {
            format: {
                type: 'json_object'
            }
        },
        temperature: 0
    })

    const text = response.output_text ?? ''
    const json = JSON.parse(text)
    const safe = await jobDescriptionSchema.validate(json)
    return {
        ...safe,
        sourceUrl: url
    }
}
