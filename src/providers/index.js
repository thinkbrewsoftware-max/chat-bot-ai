import * as cloudcode from '../cloudcode/index.js';
import * as ollama from './ollama.js';
import { getModelFamily } from '../constants.js';

/**
 * Route message request to the appropriate provider
 */
export async function sendMessage(request, accountManager) {
    const family = getModelFamily(request.model);

    if (family === 'claude' || family === 'gemini') {
        return cloudcode.sendMessage(request, accountManager);
    }

    // Default to Ollama for other models
    return ollama.sendMessage(request);
}

/**
 * Route streaming message request to the appropriate provider
 */
export async function* sendMessageStream(request, accountManager) {
    const family = getModelFamily(request.model);

    if (family === 'claude' || family === 'gemini') {
        yield* cloudcode.sendMessageStream(request, accountManager);
        return;
    }

    // Use Ollama streaming
    yield* ollama.sendMessageStream(request);
}

/**
 * List all available models from all providers
 */
export async function listModels(token) {
    const [cloudModels, ollamaModels] = await Promise.all([
        cloudcode.listModels(token).catch(() => ({ data: [] })),
        ollama.listModels().catch(() => [])
    ]);

    const cloudModelsData = cloudModels.data || [];

    return {
        data: [...cloudModelsData, ...ollamaModels]
    };
}
