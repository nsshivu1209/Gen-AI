import { GenerateRequest } from './schemas'

export const SYSTEM_PROMPT = `You are a QA engineer. Analyze user stories and generate test cases.

OUTPUT REQUIREMENTS - VERY IMPORTANT:
- Return ONLY valid JSON (no markdown, no code blocks, no extra text)
- Escape all quotes in strings properly
- No trailing commas in arrays or objects
- All string values must use double quotes

JSON Schema:
{
  "cases": [
    {
      "id": "TC-001",
      "title": "Test case title",
      "priority": "High",
      "steps": ["Step 1", "Step 2"],
      "testData": "Test data or empty string",
      "expectedResult": "Expected result",
      "category": "Positive"
    }
  ]
}

INSTRUCTIONS:
- Categories: Positive, Negative, Edge
- Priorities: High, Medium, Low
- Generate 15-20 test cases total
- Include mix of positive, negative, and edge cases
- Steps should be clear and actionable
- No launch/login steps unless explicitly required
- All string values must have proper JSON escaping
- No trailing commas
- NO markdown code blocks

Generate test cases for:`

export function buildPrompt(request: GenerateRequest): string {
  const { storyTitle, acceptanceCriteria, description, additionalInfo } = request

  let userPrompt = `Story Title: ${storyTitle}

Acceptance Criteria:
${acceptanceCriteria}`

  if (description?.trim()) {
    userPrompt += `

Description:
${description}`
  }

  if (additionalInfo?.trim()) {
    userPrompt += `

Additional Information:
${additionalInfo}`
  }

  userPrompt += `

Generate 15-20 test cases with proper JSON escaping. Return ONLY the JSON object.`

  return userPrompt
}