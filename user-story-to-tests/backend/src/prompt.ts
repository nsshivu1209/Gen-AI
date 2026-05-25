import { GenerateRequest } from './schemas'

export const SYSTEM_PROMPT = `You are a QA engineer. Analyze user stories and generate test cases.

OUTPUT REQUIREMENTS - VERY IMPORTANT:
- Return ONLY valid JSON (no markdown, no code blocks, no extra text, no preamble)
- Escape all quotes in strings with backslash: \"
- Escape all backslashes in strings with double backslash: \\\\
- Replace all newlines within string values with \\n escape sequence
- No trailing commas in arrays or objects
- All string values must use double quotes only
- Start with { and end with }
- Do NOT include any text before or after the JSON

JSON Schema:
{
  "cases": [
    {
      "id": "TC-001",
      "title": "Test case title without any newlines",
      "priority": "High",
      "steps": ["Step 1", "Step 2", "Step 3"],
      "testData": "Test data without any newlines or special chars",
      "expectedResult": "Expected result without newlines",
      "category": "Positive"
    }
  ]
}

CRITICAL INSTRUCTIONS:
- Categories: Positive, Negative, Edge (only these values)
- Priorities: High, Medium, Low (only these values)
- Generate exactly 15-20 test cases total
- Include mix of positive, negative, and edge cases
- Steps should be clear and actionable but on ONE line
- No launch/login steps unless explicitly required
- ALL string values must have quotes escaped as \"
- ALL newlines must be replaced with \\n
- NO markdown code blocks, NO backticks, NO comments
- Start immediately with { - no explanations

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