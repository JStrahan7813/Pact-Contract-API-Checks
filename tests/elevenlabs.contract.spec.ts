import { test, expect } from '@playwright/test';
import { PactV3, Matchers } from '@pact-foundation/pact';
import path from 'path';

const NORDIC_VOICES = [
  { name: 'Charlotte', id: 'XB0fDUnXU5powFXDhCwa', lang: 'en-se' },
  { name: 'Mimi', id: 'zrHiDhphv9ZnVXBqCLjz', lang: 'en-se' },
  { name: 'Freya', id: 'jsCUXmS5STUzBwoD5ocS', lang: 'sv-se' },
  { name: 'Elin', id: '4Ct5uMEndw4cJ7q0Jx0l', lang: 'sv-se' },
  { name: 'Soren', id: 'xj6X4BCUsv9oxohm1E8o', lang: 'da-dk' }
  
]; 

const MODEL_ID = "eleven_turbo_v2_5"; 

// Initialize Pact V3 for your local app schema setup
const provider = new PactV3({
  consumer: 'NordicVoiceMacApp',
  provider: 'ElevenLabsWebSocketAPI',
  dir: path.resolve(process.cwd(), 'pacts'),
});

test.describe('ElevenLabs Swedish Voice Contract Setup', () => {

  for (const voice of NORDIC_VOICES) {
    
    test(`Generate Contract Schema for: ${voice.name}`, async ({ request }) => {
      
      // Define the interaction logic contract shape [cite: 42]
      await provider.addInteraction({
        states: [{ description: `Voice configuration for ${voice.name} exists` }],
        uponReceiving: `an initialization message payload configuration for ${voice.name}`,
        withRequest: {
          method: 'POST', // Meta-mapped for contract logging [cite: 42]
          path: `/v1/text-to-speech/${voice.id}/stream-input`,
          query: { model_id: MODEL_ID },
          headers: { 'Content-Type': 'application/json' },
          body: {
            text: Matchers.like(" "),
            voice_settings: {
              stability: Matchers.decimal(0.5),
              similarity_boost: Matchers.decimal(0.75)
            },
            xi_api_key: Matchers.like("mock-api-key-string") // Fake key handled during local creation!
          }
        },
        willRespondWith: {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
          body: {
            audio: Matchers.like("YmFzZTY0YXVkaW9jaHVuaw=="), // Flexible string matcher for Base64 audio streams
            //isFinal: Matchers.boolean(true),
           // normalizedAlignment: Matchers.optional(Matchers.like({}))
          }
        }
      });

      // Assert payload layout compatibility locally [cite: 45]
      await provider.executeTest(async (mockServer) => {
        const response = await request.post(`${mockServer.url}/v1/text-to-speech/${voice.id}/stream-input?model_id=${MODEL_ID}`, {
          headers: { 'Content-Type': 'application/json' },
          data: {
            "text": " ", 
            "voice_settings": { "stability": 0.5, "similarity_boost": 0.75 },
            "xi_api_key": "dummy-test-key"
          }
        });
        expect(response.status()).toBe(200);
      });

    });
  }
});