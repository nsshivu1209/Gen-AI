import axios, { AxiosInstance } from 'axios'
import https from 'https'

export interface JiraProject {
  key: string
  name: string
  id: string
}

export interface JiraIssue {
  key: string
  fields: {
    summary: string
    description: string | null
    customfield_10016?: string // Acceptance Criteria (custom field ID may vary)
  }
}

export interface JiraIssueDetails {
  key: string
  summary: string
  description: string | null
  acceptanceCriteria: string | null
}

export class JiraClient {
  private client: AxiosInstance | null = null
  private host: string
  private email: string
  private apiKey: string

  constructor(host: string, email: string, apiKey: string) {
    this.host = host
    this.email = email
    this.apiKey = apiKey
    this.initializeClient()
  }

  private initializeClient(): void {
    const baseURL = this.host.endsWith('/') ? this.host.slice(0, -1) : this.host

    this.client = axios.create({
      baseURL,
      auth: {
        username: this.email,
        password: this.apiKey
      },
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      // Handle HTTPS certificate issues in development
      httpsAgent: new https.Agent({
        rejectUnauthorized: false
      })
    })
  }

  async testConnection(): Promise<boolean> {
    try {
      if (!this.client) {
        throw new Error('Jira client not initialized')
      }
      await this.client.get('/rest/api/3/myself')
      return true
    } catch (error) {
      console.error('Jira connection test failed:', error)
      return false
    }
  }

  async getProjects(): Promise<JiraProject[]> {
    try {
      if (!this.client) {
        throw new Error('Jira client not initialized')
      }

      const response = await this.client.get('/rest/api/3/project')
      
      // Filter for projects where the user has permissions
      const projects = Array.isArray(response.data) ? response.data : response.data.values || []
      
      return projects.map((project: any) => ({
        key: project.key,
        name: project.name,
        id: project.id
      }))
    } catch (error) {
      console.error('Failed to fetch Jira projects:', error)
      throw new Error(`Failed to fetch Jira projects: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  async getStories(projectKey: string): Promise<JiraIssueDetails[]> {
    try {
      if (!this.client) {
        throw new Error('Jira client not initialized')
      }

      // JQL query to get user stories (issue type = Story)
      const jql = `project = ${projectKey} AND type = Story ORDER BY created DESC`
      
      const response = await this.client.get('/rest/api/3/search', {
        params: {
          jql,
          maxResults: 50,
          fields: ['summary', 'description', 'customfield_10016']
        }
      })

      return response.data.issues.map((issue: JiraIssue) => ({
        key: issue.key,
        summary: issue.fields.summary,
        description: issue.fields.description || null,
        acceptanceCriteria: issue.fields.customfield_10016 || null
      }))
    } catch (error) {
      console.error('Failed to fetch Jira stories:', error)
      throw new Error(`Failed to fetch Jira stories: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  async getStoryDetails(issueKey: string): Promise<JiraIssueDetails> {
    try {
      if (!this.client) {
        throw new Error('Jira client not initialized')
      }

      const response = await this.client.get(`/rest/api/3/issue/${issueKey}`, {
        params: {
          fields: ['summary', 'description', 'customfield_10016']
        }
      })

      const issue = response.data
      
      return {
        key: issue.key,
        summary: issue.fields.summary,
        description: issue.fields.description || null,
        acceptanceCriteria: issue.fields.customfield_10016 || null
      }
    } catch (error) {
      console.error('Failed to fetch Jira story details:', error)
      throw new Error(`Failed to fetch Jira story details: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }
}
