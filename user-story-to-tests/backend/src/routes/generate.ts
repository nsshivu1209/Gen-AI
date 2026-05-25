import express from 'express'
import { GroqClient } from '../llm/groqClient'
import { GenerateRequestSchema, GenerateResponseContentSchema, GenerateResponse, GenerateResponseContent } from '../schemas'
import { SYSTEM_PROMPT, buildPrompt } from '../prompt'

export const generateRouter = express.Router()

generateRouter.post('/', async (req: express.Request, res: express.Response): Promise<void> => {
  try {
    // Validate request body
    const validationResult = GenerateRequestSchema.safeParse(req.body)
    
    if (!validationResult.success) {
      res.status(400).json({
        error: `Validation error: ${validationResult.error.message}`
      })
      return
    }

    const request = validationResult.data

    // Build prompts
    const userPrompt = buildPrompt(request)

    // Create GroqClient instance here to ensure env vars are loaded
    const groqClient = new GroqClient()

    // Generate tests using Groq
    try {
      const groqResponse = await groqClient.generateTests(SYSTEM_PROMPT, userPrompt)
      
      // Parse the JSON content (already stringified by groqClient)
      let parsedResponse: GenerateResponseContent
      try {
        // The groqResponse.content is already stringified JSON
        const parsed = JSON.parse(groqResponse.content)
        parsedResponse = parsed
        console.log('✅ Successfully parsed groqResponse.content')
      } catch (parseError) {
        console.error('❌ Invalid JSON from LLM:', parseError)
        console.error('Content preview:', groqResponse.content?.substring(0, 200))
        res.status(502).json({
          error: `Failed to parse LLM response: ${parseError instanceof Error ? parseError.message : 'Unknown error'}`
        })
        return
      }

      // Validate the response content schema
      const responseValidation = GenerateResponseContentSchema.safeParse(parsedResponse)
      if (!responseValidation.success) {
        console.error('LLM schema mismatch:', responseValidation.error.format())
        res.status(502).json({
          error: 'LLM response does not match expected schema'
        })
        return
      }

      // Add token usage info if available
      const finalResponse: GenerateResponse = {
        ...responseValidation.data,
        model: groqResponse.model ?? responseValidation.data.model,
        promptTokens: groqResponse.promptTokens,
        completionTokens: groqResponse.completionTokens
      }

      res.json(finalResponse)
    } catch (llmError) {
      const message = llmError instanceof Error ? llmError.message : 'Unknown error'
      console.error('LLM error:', message)
      res.status(502).json({
        error: `Failed to generate tests from LLM service: ${message}`
      })
      return
    }
  } catch (error) {
    console.error('Error in generate route:', error)
    res.status(500).json({
      error: 'Internal server error'
    })
  }
})