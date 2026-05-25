import fetch from 'node-fetch'
import { GenerateResponse } from '../schemas'

interface GroqResponse {
  content: string
  model?: string
  promptTokens: number
  completionTokens: number
}

export class GroqClient {
  private apiKey: string
  private baseUrl: string
  private model: string

  constructor() {
    this.apiKey = process.env.groq_API_KEY || ''
    this.baseUrl = process.env.groq_API_BASE || 'https://api.groq.com/openai/v1'
    this.model = process.env.groq_MODEL || 'meta-llama/llama-4-scout-17b-16e-instruct'

    if (!this.apiKey) {
      console.warn('groq_API_KEY not found in environment variables')
    } else {
      console.log('Groq API key configured successfully')
      console.log(`Using model: ${this.model}`)
      console.log(`API endpoint: ${this.baseUrl}/chat/completions`)
    }
  }

  async generateTests(systemPrompt: string, userPrompt: string): Promise<GroqResponse> {
    const endpoint = `${this.baseUrl}/chat/completions`
    const requestBody = {
      model: this.model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.2
    }

    console.log('🚀 Making Groq API call:')
    console.log(`📍 Endpoint: ${endpoint}`)
    console.log(`🤖 Model: ${this.model}`)
    console.log(`🔑 API Key: ${this.apiKey.substring(0, 10)}...${this.apiKey.substring(this.apiKey.length - 4)}`)
    console.log(`📝 Request body:`, JSON.stringify(requestBody, null, 2))

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
      })

      console.log(`📊 Response status: ${response.status} ${response.statusText}`)
      console.log(`📋 Response headers:`, Object.fromEntries(response.headers.entries()))

      if (!response.ok) {
        const errorText = await response.text()
        console.log(`❌ Error response body:`, errorText)
        throw new Error(`Groq API error: ${response.status} ${response.statusText} - ${errorText}`)
      }

      const data = await response.json() as any
      console.log(`✅ Success response:`, JSON.stringify(data, null, 2))

      const content = data.choices?.[0]?.message?.content ?? data.choices?.[0]?.content

      if (!content) {
        throw new Error('No content received from Groq API')
      }

      console.log(`📄 Raw Groq response (first 500 chars): ${content.substring(0, 500)}`)
      console.log(`📊 Total response length: ${content.length} characters`)

      // Extract JSON from markdown code blocks if present
      let jsonContent = content.replace(/```(?:json)?\r?\n?/g, '').replace(/```\r?\n?/g, '').trim()

      // If the model returned extra text around the JSON, isolate the JSON object
      const firstBrace = jsonContent.indexOf('{')
      const lastBrace = jsonContent.lastIndexOf('}')
      if (firstBrace !== -1 && lastBrace !== -1 && firstBrace < lastBrace) {
        jsonContent = jsonContent.slice(firstBrace, lastBrace + 1).trim()
      }

      // Comprehensive JSON cleanup for common LLM issues
      let cleanedContent = jsonContent
        .replace(/[\r\n]+/g, ' ')  // Replace all newlines with spaces
        .replace(/,\s*,/g, ',')  // Remove double commas
        .replace(/,([\s]*[}\]])/g, '$1')  // Remove trailing commas before } or ]
        .replace(/:\s*,/g, ': null,')  // Fix missing values
        .replace(/,\s*]/g, ']')  // Remove commas before ]
        .replace(/,\s*}/g, '}')  // Remove commas before }
        .replace(/:\s+'/g, ':"')  // Fix single quotes after colons (start)
        .replace(/':,/g, '":,')  // Fix single quotes before comma
        .replace(/':}/g, '":}')  // Fix single quotes before }
        .replace(/':]/g, '":')  // Fix single quotes before ]

      let parsedData: any
      try {
        parsedData = JSON.parse(cleanedContent)
        console.log('✅ Successfully parsed JSON with initial cleanup')
      } catch (parseError: any) {
        // Log raw content for debugging
        const errorPos = parseError.message?.match(/position (\d+)/)?.[1]
        const posNum = parseInt(errorPos) || 1845
        console.log(`📌 Raw content around error position (${Math.max(0, posNum - 100)}-${posNum + 100}):`)
        console.log(jsonContent.substring(Math.max(0, posNum - 100), posNum + 100))
        console.log(`Parse error at position ${posNum}:`, parseError.message)

        // Try more aggressive character-by-character fixes
        try {
          let fixedContent = ''
          let inString = false
          let escaped = false
          let bracketDepth = 0
          let braceDepth = 0

          for (let i = 0; i < cleanedContent.length; i++) {
            const char = cleanedContent[i]
            const prevChar = i > 0 ? cleanedContent[i - 1] : ''
            const nextChar = cleanedContent[i + 1] || ''

            // Handle escape sequences
            if (escaped) {
              fixedContent += char
              escaped = false
              continue
            }

            if (char === '\\' && inString) {
              fixedContent += char
              escaped = true
              continue
            }

            // Toggle string mode on unescaped quotes
            if (char === '"') {
              inString = !inString
              fixedContent += char
              continue
            }

            // Track bracket/brace depth when not in string
            if (!inString) {
              if (char === '[') bracketDepth++
              if (char === ']') bracketDepth--
              if (char === '{') braceDepth++
              if (char === '}') braceDepth--
            }

            // Skip control characters inside strings
            if (inString && char.charCodeAt(0) < 32 && char !== ' ') {
              continue // Skip control characters
            }

            fixedContent += char
          }

          parsedData = JSON.parse(fixedContent)
          console.log('✅ Successfully parsed JSON after character-by-character fixes')
        } catch (secondError) {
          console.log('Second attempt failed, trying JSON recovery...')
          
          // Try to extract valid JSON from the content
          const allBraces = []
          let braceCount = 0
          for (let i = 0; i < cleanedContent.length; i++) {
            if (cleanedContent[i] === '{') {
              if (braceCount === 0) allBraces.push(i)
              braceCount++
            } else if (cleanedContent[i] === '}') {
              braceCount--
              if (braceCount === 0 && allBraces.length > 0) {
                allBraces.push(i)
                break
              }
            }
          }

          if (allBraces.length >= 2) {
            try {
              const jsonStr = cleanedContent.substring(allBraces[0], allBraces[1] + 1)
              parsedData = JSON.parse(jsonStr)
              console.log('✅ Successfully parsed JSON using brace recovery')
            } catch (thirdError) {
              console.log('Brace recovery failed, attempting final cleanup...')
              
              // Final attempt: strip all problematic characters more aggressively
              const lastAttempt = cleanedContent
                .substring(allBraces[0], allBraces[1] + 1)
                .replace(/[\x00-\x1F\x7F]/g, '') // Remove control characters
                .replace(/\\+"/g, '"') // Fix over-escaped quotes
              
              try {
                parsedData = JSON.parse(lastAttempt)
                console.log('✅ Successfully parsed JSON with final cleanup')
              } catch (finalError) {
                throw new Error(`Invalid JSON response from Groq API: ${parseError.message}. First 500 chars: ${cleanedContent.substring(0, 500)}`)
              }
            }
          } else {
            throw new Error(`Invalid JSON response from Groq API: ${parseError.message}. Content contains no valid JSON structure.`)
          }
        }
      }

      return {
        content: JSON.stringify(parsedData),  // ✅ Single stringification
        model: data.model,
        promptTokens: data.usage?.prompt_tokens || 0,
        completionTokens: data.usage?.completion_tokens || 0
      }

    } catch (error) {
      console.error('Error in GroqClient:', error instanceof Error ? error.message : error)
      throw error instanceof Error ? error : new Error('Unknown error occurred in GroqClient')
    }
  }
}