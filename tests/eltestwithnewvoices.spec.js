import { test, expect } from '@playwright/test';
import WebSocket from 'ws';
import fs from 'fs';

/**
 * THE REVISED VOICE LIST
 * Only includes Charlotte, Mimi, Freya, and Elin.
 */
const NORDIC_VOICES = [
  { name: 'Søren', id: 'xj6X4BCUsv9oxohm1E8o', lang: 'da-dk' },
  { name: 'Charlotte', id: 'XB0fDUnXU5powFXDhCwa', lang: 'en-se' },
  { name: 'Mimi', id: 'zrHiDhphv9ZnVXBqCLjz', lang: 'en-se' },
  { name: 'Elin', id: '4Ct5uMEndw4cJ7q0Jx0l', lang: 'sv-se' },
  { name: 'Ola', id: '7UMEOkIJdI4hjmR2SWNq', lang: 'sv-se' },
  { name: 'Mathias', id: 'ygiXC2Oa1BiHksD3WkJZ', lang: 'da-dk' },
  { name: 'Camilla', id: '4RklGmuxoAskAbGXplXN', lang: 'da-dk' },
  { name: 'Peter', id: 'qhEux886xDKbOdF7jkFP', lang: 'da-dk' },
  { name: 'Mia', id: 'uNsWM1StCcpydKYOjKyu', lang: 'nb-no' },
  { name: 'Helge', id: 'vUmLiNBm6MDcy1NUHaVr', lang: 'nb-no' },
  { name: 'Martin', id: '9pRpxWU0T7UFt2oEMH6n', lang: 'nb-no' },
  { name: 'Johannes', id: '', lang: 'nb-no' }
 
];

//const MODEL_ID = "eleven_multilingual_v2";
const MODEL_ID = "eleven_turbo_v2_5";
//const MODEL_ID = "eleven_flash_v2_5";
const API_KEY = "sk_a87a35aac4b4c07f80ef75348abf6abf4c9d140d203df3ed";

test.describe('ElevenLabs Swedish Voice Suite', () => {

  for (const voice of NORDIC_VOICES) {
    
    test(`Voice Test: ${voice.name}`, async () => {
      const fileName = `./${voice.name}_test_sample.mp3`;

      // Clean up old file
      if (fs.existsSync(fileName)) {
        fs.unlinkSync(fileName);
      }

      await new Promise((resolve, reject) => {
        const url = `wss://api.elevenlabs.io/v1/text-to-speech/${voice.id}/stream-input?model_id=${MODEL_ID}`;
        const ws = new WebSocket(url);

        ws.on('open', () => {
          console.log(`>>> Connection established for ${voice.name}`);

          // Step 1: Send Configuration
          ws.send(JSON.stringify({
            "text": " ", 
            "voice_settings": { "stability": 0.5, "similarity_boost": 0.75 },
            "xi_api_key": API_KEY 
          }));

          // Step 2: Send Speech Text
          const greeting = `Hej, detta är ${voice.name}. Jag testar min röst i ${voice.lang}.`;
          
          ws.send(JSON.stringify({
            "text": greeting, 
            "try_trigger_generation": true
          }));

          // Step 3: End of Stream
          ws.send(JSON.stringify({ "text": "" }));
        });

        ws.on('message', (data) => {
          const response = JSON.parse(data.toString());
          
          if (response.audio) {
            fs.appendFileSync(fileName, Buffer.from(response.audio, 'base64'));
          }
          
          if (response.isFinal) {
            console.log(`✅ ${voice.name} audio saved to ${fileName}`);
            ws.close();
            resolve(true);
          }
        });

        ws.on('error', (err) => {
          console.error(`❌ Error with ${voice.name}:`, err);
          reject(err);
        });

        // 20-second timeout per voice
        setTimeout(() => { 
          ws.terminate(); 
          reject(new Error(`Timeout for ${voice.name}`)); 
        }, 20000);
      });

      // Verify the file was created and contains data
      expect(fs.existsSync(fileName)).toBe(true);
      const stats = fs.statSync(fileName);
      expect(stats.size).toBeGreaterThan(1000);
    });
  }
});