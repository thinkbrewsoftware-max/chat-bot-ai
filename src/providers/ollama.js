/**
 * Ollama Provider for Antigravity Proxy
 */

const OLLAMA_HOST = process.env.OLLAMA_HOST || 'http://127.0.0.1:11434';

/**
 * Send a message to Ollama
 */
export async function sendMessage(anthropicRequest) {
    const { model, messages, max_tokens, system } = anthropicRequest;

    // Convert Anthropic format to Ollama format
    const ollamaMessages = [];
    if (system) {
        ollamaMessages.push({ role: 'system', content: system });
    }

    messages.forEach(msg => {
        let content = '';
        if (Array.isArray(msg.content)) {
            content = msg.content.map(c => {
                if (c.type === 'text') return c.text;
                if (c.type === 'image') return '[Image]';
                return '';
            }).join('');
        } else {
            content = msg.content;
        }
        ollamaMessages.push({ role: msg.role, content });
    });

    const response = await fetch(`${OLLAMA_HOST}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            model: model,
            messages: ollamaMessages,
            stream: false,
            options: {
                num_predict: max_tokens || 4096
            }
        })
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Ollama error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();

    return {
        id: `ollama-${Date.now()}`,
        type: 'message',
        role: 'assistant',
        model: model,
        content: [
            {
                type: 'text',
                text: data.message.content
            }
        ],
        stop_reason: 'end_turn',
        stop_sequence: null,
        usage: {
            input_tokens: 0,
            output_tokens: 0
        }
    };
}

/**
 * Send a streaming message to Ollama
 */
export async function* sendMessageStream(anthropicRequest) {
    const { model, messages, max_tokens, system } = anthropicRequest;

    // Convert Anthropic format to Ollama format
    const ollamaMessages = [];
    if (system) {
        ollamaMessages.push({ role: 'system', content: system });
    }

    messages.forEach(msg => {
        let content = '';
        if (Array.isArray(msg.content)) {
            content = msg.content.map(c => {
                if (c.type === 'text') return c.text;
                return '';
            }).join('');
        } else {
            content = msg.content;
        }
        ollamaMessages.push({ role: msg.role, content });
    });

    const response = await fetch(`${OLLAMA_HOST}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            model: model,
            messages: ollamaMessages,
            stream: true,
            options: {
                num_predict: max_tokens || 4096
            }
        })
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Ollama error: ${response.status} - ${errorText}`);
    }

    yield {
        type: 'message_start',
        message: {
            id: `ollama-${Date.now()}`,
            type: 'message',
            role: 'assistant',
            model: model,
            content: [],
            stop_reason: null,
            stop_sequence: null,
            usage: { input_tokens: 0, output_tokens: 0 }
        }
    };

    yield {
        type: 'content_block_start',
        index: 0,
        content_block: { type: 'text', text: '' }
    };

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let assistantText = '';

    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value, { stream: true });
            const lines = chunk.split('\n');

            for (const line of lines) {
                if (!line.trim()) continue;
                try {
                    const data = JSON.parse(line);
                    if (data.message && data.message.content) {
                        const deltaText = data.message.content;
                        assistantText += deltaText;
                        yield {
                            type: 'content_block_delta',
                            index: 0,
                            delta: { type: 'text_delta', text: deltaText }
                        };
                    }
                    if (data.done) {
                        // Could yield usage info here if provided by Ollama
                    }
                } catch (e) {
                    console.error('Error parsing Ollama stream chunk:', e, line);
                }
            }
        }
    } finally {
        reader.releaseLock();
    }

    yield {
        type: 'content_block_stop',
        index: 0
    };

    yield {
        type: 'message_delta',
        delta: { stop_reason: 'end_turn', stop_sequence: null },
        usage: { input_tokens: 0, output_tokens: 0 }
    };

    yield {
        type: 'message_stop'
    };
}

/**
 * List models from Ollama
 */
export async function listModels() {
    try {
        const response = await fetch(`${OLLAMA_HOST}/api/tags`);
        if (!response.ok) return [];
        const data = await response.json();
        return data.models.map(m => ({
            id: m.name,
            object: 'model',
            created: Math.floor(new Date(m.modified_at).getTime() / 1000),
            owned_by: 'ollama',
            description: `Ollama: ${m.name} (${(m.size / 1024 / 1024 / 1024).toFixed(2)} GB)`
        }));
    } catch (error) {
        // Silently fail if Ollama is not running
        return [];
    }
}
