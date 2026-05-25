import express from 'express'
import { JiraClient } from '../llm/jiraClient'
import { JiraAuthSchema, JiraCredentialsSchema } from '../schemas'

export const jiraRouter = express.Router()

// Middleware to create Jira client from request credentials
function createJiraClient(req: express.Request): JiraClient {
  const { host, email, apiKey } = req.body
  
  if (!host || !email || !apiKey) {
    throw new Error('Missing required Jira credentials: host, email, apiKey')
  }

  return new JiraClient(host, email, apiKey)
}

// POST /api/jira/validate - Test Jira connection
jiraRouter.post('/validate', async (req: express.Request, res: express.Response): Promise<void> => {
  try {
    const validationResult = JiraAuthSchema.safeParse(req.body)
    
    if (!validationResult.success) {
      res.status(400).json({
        error: `Validation error: ${validationResult.error.message}`,
        success: false
      })
      return
    }

    const jiraClient = new JiraClient(
      validationResult.data.host,
      validationResult.data.email,
      validationResult.data.apiKey
    )

    const isConnected = await jiraClient.testConnection()
    
    if (isConnected) {
      res.json({
        success: true,
        message: 'Successfully connected to Jira'
      })
    } else {
      res.status(401).json({
        success: false,
        error: 'Failed to authenticate with Jira'
      })
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error('Jira validation error:', message)
    res.status(500).json({
      success: false,
      error: message
    })
  }
})

// GET /api/jira/projects - Get all Jira projects
jiraRouter.post('/projects', async (req: express.Request, res: express.Response): Promise<void> => {
  try {
    const validationResult = JiraAuthSchema.safeParse(req.body)
    
    if (!validationResult.success) {
      res.status(400).json({
        error: `Validation error: ${validationResult.error.message}`
      })
      return
    }

    const jiraClient = new JiraClient(
      validationResult.data.host,
      validationResult.data.email,
      validationResult.data.apiKey
    )

    const projects = await jiraClient.getProjects()
    res.json({
      success: true,
      projects
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error('Error fetching Jira projects:', message)
    res.status(500).json({
      success: false,
      error: message
    })
  }
})

// POST /api/jira/stories - Get stories for a project
jiraRouter.post('/stories', async (req: express.Request, res: express.Response): Promise<void> => {
  try {
    const validationResult = JiraCredentialsSchema.safeParse(req.body)
    
    if (!validationResult.success) {
      res.status(400).json({
        error: `Validation error: ${validationResult.error.message}`
      })
      return
    }

    const { host, email, apiKey, projectKey } = validationResult.data

    const jiraClient = new JiraClient(host, email, apiKey)
    const stories = await jiraClient.getStories(projectKey)
    
    res.json({
      success: true,
      stories
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error('Error fetching Jira stories:', message)
    res.status(500).json({
      success: false,
      error: message
    })
  }
})

// POST /api/jira/story - Get specific story details
jiraRouter.post('/story', async (req: express.Request, res: express.Response): Promise<void> => {
  try {
    const validationResult = JiraCredentialsSchema.safeParse(req.body)
    
    if (!validationResult.success) {
      res.status(400).json({
        error: `Validation error: ${validationResult.error.message}`
      })
      return
    }

    const { host, email, apiKey, projectKey, issueKey } = validationResult.data

    if (!issueKey) {
      res.status(400).json({
        error: 'issueKey is required'
      })
      return
    }

    const jiraClient = new JiraClient(host, email, apiKey)
    const story = await jiraClient.getStoryDetails(issueKey)
    
    res.json({
      success: true,
      story
    })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error('Error fetching Jira story details:', message)
    res.status(500).json({
      success: false,
      error: message
    })
  }
})
