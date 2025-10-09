import { firefox } from 'playwright'
import { JSDOM } from 'jsdom'
import { Readability } from '@mozilla/readability'
import TurndownService from 'turndown'
import OpenAI from 'openai'
import {
    extractApplyUrlFromHtml,
    extractEmailFromText,
    pickLongest,
    stripHtmlTags,
    tryClickSelectors
} from './helper'
import { openaiExtract } from './openai-extract'
import { generateProposal } from './openai-proposal'
import { RequestBody, ResponseBody } from './types'

const TIMEOUT_MS = 15000
const td = new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced' })

export async function processApplication(opts: RequestBody): Promise<ResponseBody | undefined> {
    const browser = await firefox.launch({ headless: true })
    const context = await browser.newContext({
        locale: 'de-DE',
        userAgent:
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'
    })

    // block heavy assets for speed
    await context.route('**/*', route => {
        const t = route.request().resourceType()
        if (['image', 'media', 'font'].includes(t)) return route.abort()
        route.continue()
    })

    const page = await context.newPage()
    page.setDefaultTimeout(TIMEOUT_MS)

    try {
        await page.goto(opts.url, { waitUntil: 'domcontentloaded', timeout: TIMEOUT_MS })
        await tryClickSelectors(page, [
            'button:has-text("Alle akzeptieren")',
            'button:has-text("Akzeptieren")',
            'button:has-text("Accept all")',
            '[aria-label*="accept" i]',
            '[data-testid*="accept" i]'
        ])
        await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {})

        // Grab full HTML
        const html = await page.content()

        // Attempt to read main content via Readability
        const dom = new JSDOM(html, { url: opts.url })
        const reader = new Readability(dom.window.document)
        const article = reader.parse()
        const mainHtml = article?.content ?? ''
        const mainText = article?.textContent ?? ''

        // Meta/title fallbacks
        const meta = await page.evaluate(() => {
            const get = (sel: string, attr = 'content') =>
                document.querySelector(sel)?.getAttribute(attr) || undefined
            return {
                titleTag: document.querySelector('h1')?.textContent?.trim() || document.title,
                ogTitle: get('meta[property="og:title"]'),
                site: get('meta[property="og:site_name"]'),
                desc: get('meta[name="description"]')
            }
        })

        // Convert cleaned HTML → Markdown
        const markdown = td.turndown(mainHtml || '') || stripHtmlTags(mainHtml) || mainText

        // Heuristics
        const email = extractEmailFromText(dom.window.document.body.textContent || '')
        const applyUrl = extractApplyUrlFromHtml(html)

        // If content is suspiciously short, fallback to body text
        const bodyText = dom.window.document.body.textContent || ''
        const contentForLLM =
            markdown && markdown.length > 400
                ? markdown
                : stripHtmlTags(pickLongest(markdown, mainText, bodyText, meta.desc))

        // Extract content from job posting
        const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
        const extracted = await openaiExtract(client, opts.url, contentForLLM, email, applyUrl)

        // Generate proposal
        const proposal = await generateProposal(client, extracted, opts)

        const result: ResponseBody = {
            project: extracted,
            contactEmail: email ?? undefined,
            proposal
        }

        return result
    } catch (err: any) {
        console.error('[ERROR]', err?.message || err)
        process.exitCode = 1
    } finally {
        await context.close()
        await browser.close()
    }
}
