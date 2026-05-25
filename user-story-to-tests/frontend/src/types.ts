export interface GenerateRequest {
  storyTitle: string
  acceptanceCriteria: string
  description?: string
  additionalInfo?: string
}

export interface TestCase {
  id: string
  title: string
  priority: string
  steps: string[]
  testData?: string
  expectedResult: string
  category: string
}

export interface GenerateResponse {
  cases: TestCase[]
  model?: string
  promptTokens: number
  completionTokens: number
}

// Jira Integration Types
export interface JiraCredentials {
  host: string
  email: string
  apiKey: string
}

export interface JiraProject {
  key: string
  name: string
  id: string
}

export interface JiraIssueDetails {
  key: string
  summary: string
  description: string | null
  acceptanceCriteria: string | null
}

export interface JiraAuthResponse {
  success: boolean
  message?: string
  error?: string
}

export interface JiraProjectsResponse {
  success: boolean
  projects: JiraProject[]
  error?: string
}

export interface JiraStoriesResponse {
  success: boolean
  stories: JiraIssueDetails[]
  error?: string
}

export interface JiraStoryResponse {
  success: boolean
  story: JiraIssueDetails
  error?: string
}