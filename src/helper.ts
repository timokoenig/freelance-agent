import { JSDOM } from 'jsdom'
import { linkSchema } from './types'
import * as yup from 'yup'

// Strips HTML tags from a string
export function stripHtmlTags(s?: string | null) {
    if (!s) return ''
    return s
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
}

// Picks the longest string from the provided parts
export function pickLongest(...parts: Array<string | undefined | null>) {
    const filtered = parts.filter(Boolean) as string[]
    return filtered.sort((a, b) => b.length - a.length)[0]
}

// Tries to click on the first matching selector from the list
export async function tryClickSelectors(page: import('playwright').Page, selectors: string[]) {
    for (const s of selectors) {
        const el = await page.$(s)
        if (el) {
            try {
                await el.click({ timeout: 1500 })
                break
            } catch {}
        }
    }
}

// Extracts email addresses from text
export function extractEmailFromText(text: string): string | undefined {
    const m = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)
    return m ? m[0] : undefined
}

// Extracts application URL from HTML content
export function extractApplyUrlFromHtml(html: string): string | undefined {
    const dom = new JSDOM(html)
    const links = [...dom.window.document.querySelectorAll('a')] as HTMLAnchorElement[]
    const hit =
        links.find(a =>
            /bewerben|apply|jetzt\s*bewerben|online\s*bewerben|bewerbung/i.test(a.textContent || '')
        ) || links.find(a => /application|careers|jobs|karriere|stellen/i.test(a.textContent || ''))
    return hit?.href
}

// Truncates a string to a maximum length
const MAX_MARKDOWN_CHARS = 12000
export function truncate(s: string, max = MAX_MARKDOWN_CHARS) {
    return s.length > max ? s.slice(0, max) : s
}

// Formats a number as Euro currency string
export function euro(n?: number) {
    if (typeof n !== 'number') return undefined
    return `${n.toFixed(0)} €/h`
}

// Joins user profile and job data into a prompt for proposal generation
export function joinLinks(links: yup.InferType<typeof linkSchema>[]) {
    return links.map(l => `${l.label}: ${l.url}`).join(' · ')
}

// Cap words to a maximum number of words
export function capWords(text: string, maxWords: number) {
    const parts = text.split(/\s+/)
    return parts.length > maxWords ? parts.slice(0, maxWords).join(' ') + ' …' : text
}
