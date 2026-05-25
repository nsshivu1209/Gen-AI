import {
  JiraCredentials,
  JiraAuthResponse,
  JiraProjectsResponse,
  JiraStoriesResponse,
  JiraStoryResponse
} from './types'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8091/api'

export async function validateJiraConnection(credentials: JiraCredentials): Promise<JiraAuthResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/jira/validate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(credentials),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }))
      return {
        success: false,
        error: errorData.error || `HTTP error! status: ${response.status}`
      }
    }

    const data: JiraAuthResponse = await response.json()
    return data
  } catch (error) {
    console.error('Error validating Jira connection:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    }
  }
}

export async function fetchJiraProjects(credentials: JiraCredentials): Promise<JiraProjectsResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/jira/projects`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(credentials),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }))
      return {
        success: false,
        projects: [],
        error: errorData.error || `HTTP error! status: ${response.status}`
      }
    }

    const data: JiraProjectsResponse = await response.json()
    return data
  } catch (error) {
    console.error('Error fetching Jira projects:', error)
    return {
      success: false,
      projects: [],
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    }
  }
}

export async function fetchJiraStories(
  credentials: JiraCredentials,
  projectKey: string
): Promise<JiraStoriesResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/jira/stories`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        ...credentials,
        projectKey
      }),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }))
      return {
        success: false,
        stories: [],
        error: errorData.error || `HTTP error! status: ${response.status}`
      }
    }

    const data: JiraStoriesResponse = await response.json()
    return data
  } catch (error) {
    console.error('Error fetching Jira stories:', error)
    return {
      success: false,
      stories: [],
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    }
  }
}

export async function fetchJiraStoryDetails(
  credentials: JiraCredentials,
  issueKey: string
): Promise<JiraStoryResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/jira/story`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        ...credentials,
        projectKey: '', // Not needed for individual story fetch
        issueKey
      }),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }))
      return {
        success: false,
        story: {
          key: '',
          summary: '',
          description: null,
          acceptanceCriteria: null
        },
        error: errorData.error || `HTTP error! status: ${response.status}`
      }
    }

    const data: JiraStoryResponse = await response.json()
    return data
  } catch (error) {
    console.error('Error fetching Jira story details:', error)
    return {
      success: false,
      story: {
        key: '',
        summary: '',
        description: null,
        acceptanceCriteria: null
      },
      error: error instanceof Error ? error.message : 'Unknown error occurred'
    }
  }
}
