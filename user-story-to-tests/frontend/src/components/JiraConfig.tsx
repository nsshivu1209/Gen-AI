import { useState } from 'react'
import { JiraCredentials, JiraProject, JiraIssueDetails } from '../types'
import { validateJiraConnection, fetchJiraProjects, fetchJiraStories } from '../jiraApi'

interface JiraConfigProps {
  onCredentialsValidated: (credentials: JiraCredentials) => void
  onProjectsLoaded: (projects: JiraProject[]) => void
  onStoriesLoaded: (stories: JiraIssueDetails[]) => void
  onStorySelected: (story: JiraIssueDetails) => void
}

export function JiraConfig({
  onCredentialsValidated,
  onProjectsLoaded,
  onStoriesLoaded,
  onStorySelected
}: JiraConfigProps) {
  const [jiraHost, setJiraHost] = useState('')
  const [jiraEmail, setJiraEmail] = useState('')
  const [jiraApiKey, setJiraApiKey] = useState('')
  const [isValidating, setIsValidating] = useState(false)
  const [validationError, setValidationError] = useState<string | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const [projects, setProjects] = useState<JiraProject[]>([])
  const [selectedProject, setSelectedProject] = useState<string>('')
  const [isLoadingProjects, setIsLoadingProjects] = useState(false)
  const [stories, setStories] = useState<JiraIssueDetails[]>([])
  const [selectedStory, setSelectedStory] = useState<string>('')
  const [isLoadingStories, setIsLoadingStories] = useState(false)

  const credentials: JiraCredentials = {
    host: jiraHost,
    email: jiraEmail,
    apiKey: jiraApiKey
  }

  const handleValidateConnection = async () => {
    if (!jiraHost.trim() || !jiraEmail.trim() || !jiraApiKey.trim()) {
      setValidationError('Please fill in all Jira credentials')
      return
    }

    setIsValidating(true)
    setValidationError(null)

    try {
      const result = await validateJiraConnection(credentials)
      
      if (result.success) {
        setIsConnected(true)
        onCredentialsValidated(credentials)
        
        // Fetch projects after successful connection
        setIsLoadingProjects(true)
        const projectsResult = await fetchJiraProjects(credentials)
        
        if (projectsResult.success) {
          setProjects(projectsResult.projects)
          onProjectsLoaded(projectsResult.projects)
        } else {
          setValidationError(projectsResult.error || 'Failed to fetch projects')
        }
        setIsLoadingProjects(false)
      } else {
        setValidationError(result.error || 'Failed to connect to Jira')
        setIsConnected(false)
      }
    } catch (error) {
      setValidationError(error instanceof Error ? error.message : 'Unknown error')
      setIsConnected(false)
    } finally {
      setIsValidating(false)
    }
  }

  const handleProjectChange = async (projectKey: string) => {
    setSelectedProject(projectKey)
    setSelectedStory('')
    setStories([])
    onStoriesLoaded([])

    if (!projectKey) {
      return
    }

    setIsLoadingStories(true)
    try {
      const result = await fetchJiraStories(credentials, projectKey)
      
      if (result.success) {
        setStories(result.stories)
        onStoriesLoaded(result.stories)
      } else {
        setValidationError(result.error || 'Failed to fetch stories')
      }
    } catch (error) {
      setValidationError(error instanceof Error ? error.message : 'Unknown error')
    } finally {
      setIsLoadingStories(false)
    }
  }

  const handleStoryChange = (storyKey: string) => {
    setSelectedStory(storyKey)
    
    if (storyKey) {
      const selectedStoryData = stories.find(s => s.key === storyKey)
      if (selectedStoryData) {
        onStorySelected(selectedStoryData)
      }
    }
  }

  return (
    <div className="jira-config">
      <div className="jira-config-section">
        <h3>Jira Configuration</h3>
        
        <div className="form-group">
          <label htmlFor="jira-host">Jira Host URL</label>
          <input
            id="jira-host"
            type="text"
            placeholder="https://your-domain.atlassian.net"
            value={jiraHost}
            onChange={(e) => setJiraHost(e.target.value)}
            disabled={isConnected}
          />
        </div>

        <div className="form-group">
          <label htmlFor="jira-email">Email</label>
          <input
            id="jira-email"
            type="email"
            placeholder="your-email@example.com"
            value={jiraEmail}
            onChange={(e) => setJiraEmail(e.target.value)}
            disabled={isConnected}
          />
        </div>

        <div className="form-group">
          <label htmlFor="jira-api-key">API Key</label>
          <input
            id="jira-api-key"
            type="password"
            placeholder="Enter your Jira API key"
            value={jiraApiKey}
            onChange={(e) => setJiraApiKey(e.target.value)}
            disabled={isConnected}
          />
        </div>

        <button
          onClick={handleValidateConnection}
          disabled={isValidating || isConnected}
          className="btn-primary"
        >
          {isValidating ? 'Validating...' : isConnected ? '✓ Connected' : 'Connect to Jira'}
        </button>

        {validationError && (
          <div className="error-message">{validationError}</div>
        )}
      </div>

      {isConnected && projects.length > 0 && (
        <div className="jira-config-section">
          <h3>Select Project</h3>
          
          <div className="form-group">
            <label htmlFor="project-select">Project</label>
            <select
              id="project-select"
              value={selectedProject}
              onChange={(e) => handleProjectChange(e.target.value)}
              disabled={isLoadingProjects}
            >
              <option value="">-- Select a Project --</option>
              {projects.map((project) => (
                <option key={project.key} value={project.key}>
                  {project.name} ({project.key})
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {selectedProject && stories.length > 0 && (
        <div className="jira-config-section">
          <h3>Select User Story</h3>
          
          <div className="form-group">
            <label htmlFor="story-select">User Story</label>
            <select
              id="story-select"
              value={selectedStory}
              onChange={(e) => handleStoryChange(e.target.value)}
              disabled={isLoadingStories}
            >
              <option value="">-- Select a Story --</option>
              {stories.map((story) => (
                <option key={story.key} value={story.key}>
                  {story.key}: {story.summary}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      <style>{`
        .jira-config {
          background: #f9f9f9;
          border: 1px solid #ddd;
          border-radius: 8px;
          padding: 20px;
          margin-bottom: 30px;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        }

        .jira-config-section {
          margin-bottom: 20px;
        }

        .jira-config-section h3 {
          margin-bottom: 15px;
          font-size: 16px;
          font-weight: 600;
          color: #333;
        }

        .form-group {
          margin-bottom: 12px;
        }

        .form-group label {
          display: block;
          margin-bottom: 5px;
          font-weight: 500;
          font-size: 14px;
          color: #555;
        }

        .form-group input,
        .form-group select {
          width: 100%;
          padding: 10px;
          border: 1px solid #ddd;
          border-radius: 4px;
          font-size: 14px;
          font-family: inherit;
        }

        .form-group input:disabled,
        .form-group select:disabled {
          background-color: #f0f0f0;
          cursor: not-allowed;
        }

        .form-group input:focus,
        .form-group select:focus {
          outline: none;
          border-color: #0066cc;
          box-shadow: 0 0 0 3px rgba(0, 102, 204, 0.1);
        }

        .btn-primary {
          background-color: #0066cc;
          color: white;
          border: none;
          padding: 10px 20px;
          border-radius: 4px;
          cursor: pointer;
          font-size: 14px;
          font-weight: 500;
          transition: background-color 0.2s;
        }

        .btn-primary:hover:not(:disabled) {
          background-color: #0052a3;
        }

        .btn-primary:disabled {
          background-color: #999;
          cursor: not-allowed;
          opacity: 0.6;
        }

        .error-message {
          color: #d32f2f;
          background-color: #ffebee;
          border: 1px solid #ef5350;
          padding: 12px;
          border-radius: 4px;
          margin-top: 10px;
          font-size: 14px;
        }
      `}</style>
    </div>
  )
}
