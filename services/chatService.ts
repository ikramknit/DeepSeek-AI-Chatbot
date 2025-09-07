import type { Message } from '../types';
import { Sender } from '../types';

const DEEPSEEK_API_URL = 'https://api.deepseek.com/v1/chat/completions';
const DEEPSEEK_MODEL = 'deepseek-chat';

const apiKey = 'sk-958a15efd10f4fb7ba022f9020673f11';

// Function to map our internal message format to the DeepSeek API format
const formatMessagesForApi = (messages: Message[]) => {
    // The system prompt is now the first message in the history.
    const apiMessages = [
        {
            role: 'system',
            content: 'You are a helpful and professional AI assistant with a sleek and modern persona, inspired by the style of DeepSeek. Provide concise, accurate, and well-structured answers.'
        },
        ...messages
            // Filter out the initial greeting message
            .filter(msg => msg.id !== 'initial-message')
            .map(msg => ({
                role: msg.sender === Sender.User ? 'user' : 'assistant',
                content: msg.text,
            }))
    ];
    
    // Don't send the model's empty placeholder message
    const lastMessage = apiMessages[apiMessages.length - 1];
    if (lastMessage && lastMessage.role === 'assistant' && lastMessage.content === '') {
        apiMessages.pop();
    }
    
    return apiMessages;
};


export async function sendMessage(
    messages: Message[],
): Promise<ReadableStream<string>> {
    const apiMessages = formatMessagesForApi(messages);

    const response = await fetch(DEEPSEEK_API_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
            model: DEEPSEEK_MODEL,
            messages: apiMessages,
            stream: true,
        }),
    });

    if (!response.ok) {
        const errorBody = await response.json().catch(() => ({ error: { message: 'Failed to parse error response.' }}));
        const errorMessage = errorBody.error?.message || `${response.status} ${response.statusText}`;
        throw new Error(`API Error: ${errorMessage}`);
    }

    if (!response.body) {
        throw new Error("Response body is null");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    return new ReadableStream({
        async start(controller) {
            let buffer = '';
            
            function push() {
                reader.read().then(({ done, value }) => {
                    if (done) {
                        controller.close();
                        return;
                    }
                    
                    buffer += decoder.decode(value, { stream: true });
                    const lines = buffer.split('\n');
                    buffer = lines.pop() || ''; // Keep the last partial line in buffer

                    for (const line of lines) {
                        if (line.startsWith('data: ')) {
                            const data = line.substring(6).trim();
                            if (data === '[DONE]') {
                                controller.close();
                                return;
                            }
                            if (data) {
                                try {
                                    const json = JSON.parse(data);
                                    const content = json.choices[0]?.delta?.content;
                                    if (content) {
                                        controller.enqueue(content);
                                    }
                                } catch (e) {
                                    console.error('Error parsing stream data:', e);
                                }
                            }
                        }
                    }
                    
                    push();
                }).catch(err => {
                    console.error('Stream reading error:', err);
                    controller.error(err);
                })
            }
            
            push();
        }
    });
}