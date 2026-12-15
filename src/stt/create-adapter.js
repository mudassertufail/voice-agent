import { DeepgramAdapter } from './adapters/deepgram.js';
import { OpenAIAdapter } from './adapters/openai.js';

const adapterFactories = new Map([
  ['deepgram', (env) => new DeepgramAdapter({
    apiKey: env.DEEPGRAM_API_KEY,
    model: env.DEEPGRAM_MODEL || 'nova-3',
    timeoutInSeconds: Number(env.DEEPGRAM_TIMEOUT_SECONDS) || 1800,
  })],
  ['openai', (env) => new OpenAIAdapter({
    apiKey: env.OPENAI_API_KEY,
    model: env.OPENAI_STT_MODEL || 'whisper-1',
  })],
]);

export function registerSTTAdapter(provider, factory) {
  const providerName = String(provider).toLowerCase();
  if (!providerName || typeof factory !== 'function') {
    throw new Error('Register an adapter with a provider name and factory function.');
  }
  adapterFactories.set(providerName, factory);
}

export function createSTTAdapter(provider, env = process.env) {
  const providerName = (provider || env.STT_PROVIDER || 'deepgram').toLowerCase();
  const factory = adapterFactories.get(providerName);
  if (!factory) {
    throw new Error(`Unsupported STT_PROVIDER "${providerName}". Register a provider adapter first.`);
  }
  return factory(env);
}
