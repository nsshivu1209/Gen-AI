import { z } from 'zod'

export const GenerateRequestSchema = z.object({
  storyTitle: z.string().min(1, 'Story title is required'),
  acceptanceCriteria: z.string().min(1, 'Acceptance criteria is required'),
  description: z.string().optional(),
  additionalInfo: z.string().optional()
})

export const TestCaseSchema = z.object({
  id: z.string(),
  title: z.string(),
  priority: z.string(),
  steps: z.array(z.string()),
  testData: z.string().optional(),
  expectedResult: z.string(),
  category: z.string()
})

export const GenerateResponseContentSchema = z.object({
  cases: z.array(TestCaseSchema),
  model: z.string().optional()
})

export const GenerateResponseSchema = GenerateResponseContentSchema.extend({
  promptTokens: z.number(),
  completionTokens: z.number()
})

// Type exports
export type GenerateRequest = z.infer<typeof GenerateRequestSchema>
export type TestCase = z.infer<typeof TestCaseSchema>
export type GenerateResponseContent = z.infer<typeof GenerateResponseContentSchema>
export type GenerateResponse = z.infer<typeof GenerateResponseSchema>

// Jira Integration Schemas
export const JiraAuthSchema = z.object({
  host: z.string().url('Invalid Jira host URL'),
  email: z.string().email('Invalid email address'),
  apiKey: z.string().min(1, 'API key is required')
})

export const JiraIssueDetailsSchema = z.object({
  key: z.string(),
  summary: z.string(),
  description: z.string().nullable(),
  acceptanceCriteria: z.string().nullable()
})

export const JiraProjectSchema = z.object({
  key: z.string(),
  name: z.string(),
  id: z.string()
})

export const JiraCredentialsSchema = z.object({
  host: z.string().url('Invalid Jira host URL'),
  email: z.string().email('Invalid email address'),
  apiKey: z.string().min(1, 'API key is required'),
  projectKey: z.string().min(1, 'Project key is required'),
  issueKey: z.string().optional()
})

// Jira Type exports
export type JiraAuth = z.infer<typeof JiraAuthSchema>
export type JiraIssueDetails = z.infer<typeof JiraIssueDetailsSchema>
export type JiraProject = z.infer<typeof JiraProjectSchema>
export type JiraCredentials = z.infer<typeof JiraCredentialsSchema>