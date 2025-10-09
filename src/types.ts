import * as yup from 'yup'

export const linkSchema = yup
    .object({
        label: yup.string().trim().min(1).max(100).required(),
        url: yup.string().url('Must be a valid URL').required()
    })
    .noUnknown(true)
export type Link = yup.InferType<typeof linkSchema>

export const profileSchema = yup
    .object({
        name: yup.string().trim().min(2).max(100).required(),
        title: yup.string().trim().min(2).max(120).required(),
        rateEuro: yup
            .number()
            .typeError('rateEuro must be a number')
            .positive()
            .max(1000)
            .required(),
        availability: yup.string().trim().min(2).max(120).required(),
        links: yup.array().of(linkSchema).max(10).default([]),
        experience: yup.string().trim().max(5000).optional()
    })
    .noUnknown(true)
    .required()
export type Profile = yup.InferType<typeof profileSchema>

export enum AgentLanguage {
    German = 'de',
    English = 'en'
}

export enum AgentTone {
    Neutral = 'neutral',
    Friendly = 'friendly',
    Formal = 'formal'
}

export enum AgentDetail {
    Concise = 'concise',
    Standard = 'standard',
    Detailed = 'detailed'
}

export const requestBodySchema = yup
    .object({
        url: yup.string().url('Must be a valid URL').required(),
        locale: yup
            .mixed<AgentLanguage>()
            .oneOf(Object.values(AgentLanguage))
            .default(AgentLanguage.English),
        tone: yup.mixed<AgentTone>().oneOf(Object.values(AgentTone)).default(AgentTone.Neutral),
        detail: yup
            .mixed<AgentDetail>()
            .oneOf(Object.values(AgentDetail))
            .default(AgentDetail.Standard),
        profile: profileSchema
    })
    .noUnknown(true)
export type RequestBody = yup.InferType<typeof requestBodySchema>

export const jobDescriptionSchema = yup
    .object({
        title: yup.string().nullable(),
        sourceUrl: yup.string().optional(),
        company: yup.string().nullable(),
        location: yup.string().nullable(),
        remote: yup.boolean().nullable(),
        contractType: yup.string().nullable(),
        duration: yup.string().nullable(),
        skills: yup.array().of(yup.string()).default([]),
        rateText: yup.string().nullable(),
        summary: yup.string().nullable()
    })
    .noUnknown(true)
export type JobDescription = yup.InferType<typeof jobDescriptionSchema>

export const applicationProposalSchema = yup
    .object({
        subject: yup.string().nullable(),
        body: yup.string().nullable()
    })
    .noUnknown(true)
export type ApplicationProposal = yup.InferType<typeof applicationProposalSchema>

export type ResponseBody = {
    project: JobDescription
    contactEmail?: string
    proposal: ApplicationProposal
}
