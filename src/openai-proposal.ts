import OpenAI from 'openai'
import {
    ApplicationProposal,
    applicationProposalSchema,
    JobDescription,
    RequestBody
} from './types'
import { capWords, euro, joinLinks } from './helper'

const toneMap: Record<string, string> = {
    neutral: 'neutral-professional',
    friendly: 'friendly',
    formal: 'formal'
}

const detailMap: Record<string, string> = {
    concise: 'concise',
    standard: 'standard',
    detailed: 'slightly more detailed (but focused)'
}

export async function generateProposal(
    client: OpenAI,
    job: JobDescription,
    opts: RequestBody
): Promise<ApplicationProposal> {
    const system = `You are a precise assistant for freelancer applications.
Write short, tailored project proposals in English.
Guidelines:
- Keep it ~180-220 words (concise; no fluff).
- Start with value, list relevant skills and 2-3 matching results.
- Avoid generic filler; no CV dump.
- Include hourly rate/availability if provided.
- End with a clear call-to-action.
- Do NOT invent facts or placeholders.`

    const language = opts.locale === 'de' ? 'Deutsch' : 'English'
    const rate = euro(opts.profile.rateEuro)
    const links = joinLinks(opts.profile.links)
    const jobSummary = capWords(job.summary || '', 130)
    const profileLine = `${opts.profile.name}${opts.profile.title ? ', ' + opts.profile.title : ''}`
    const bullets = [
        opts.profile.rateEuro ? `Rate: ${rate}` : undefined,
        opts.profile.availability ? `Availability: ${opts.profile.availability}` : undefined,
        links ? `Links: ${links}` : undefined,
        opts.profile.experience ? `Experience: ${opts.profile.experience}` : undefined
    ].filter(Boolean)
    const user = `Context:
- Source: ${job.sourceUrl}
- Role: ${job.title ?? '—'}
- Company: ${job.company ?? '—'}
- Location/Remote: ${job.location ?? '—'} / ${job.remote ? 'remote possible' : '—'}
- Contract/Duration: ${job.contractType ?? '—'} / ${job.duration ?? '—'}
- Summary: ${jobSummary || '—'}

Profile:
- ${profileLine}
- ${bullets.join('\n- ')}

Style: ${toneMap[opts.tone]} and ${detailMap[opts.detail]}.

Task:
Write a tailored project proposal (not a CV, no fluff) addressing the role, up to ~220 words.
Return the proposal in ${language}.
Return ONLY JSON with:
- subject: short subject line (≤ 80 chars)
- body: the email body (end with a clear CTA).`

    const resp = await client.responses.create({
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
        temperature: 0.2
    })

    const text = resp.output_text ?? '{}'
    const json = JSON.parse(text)
    const safe = await applicationProposalSchema.validate(json)
    return safe
}
