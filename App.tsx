import React, { useState, useEffect, useRef } from 'react';
import type { Message } from './types';
import { Sender } from './types';
import ChatMessage from './components/ChatMessage';
import ChatInput from './components/ChatInput';
import { sendMessage } from './services/chatService';

const App: React.FC = () => {
    const [messages, setMessages] = useState<Message[]>([
        { id: 'initial-message', text: 'Hello! How can I assist you today?', sender: Sender.Model }
    ]);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const chatLogRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (chatLogRef.current) {
            chatLogRef.current.scrollTop = chatLogRef.current.scrollHeight;
        }
    }, [messages]);

    const handleSendMessage = async (userInput: string) => {
        setIsLoading(true);
        setError(null);

        const userMessage: Message = { id: Date.now().toString(), text: userInput, sender: Sender.User };
        const modelMessageId = (Date.now() + 1).toString();
        const modelMessagePlaceholder: Message = { id: modelMessageId, text: '', sender: Sender.Model };
        
        const messagesForApi = [...messages, userMessage];
        setMessages([...messagesForApi, modelMessagePlaceholder]);

        try {
            const stream = await sendMessage(messagesForApi);
            const reader = stream.getReader();

            let fullResponse = '';
            while (true) {
                const { value: chunk, done } = await reader.read();
                if (done) break;
                
                if (chunk) {
                    fullResponse += chunk;
                    setMessages(prev => prev.map(msg => 
                        msg.id === modelMessageId ? { ...msg, text: fullResponse } : msg
                    ));
                }
            }

        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            setError(`Error from AI: ${errorMessage}`);
            setMessages(prev => prev.map(msg => 
                msg.id === modelMessageId ? { ...msg, text: `Sorry, I encountered an error. ${errorMessage}` } : msg
            ));
        } finally {
            setIsLoading(false);
        }
    };
    
    return (
        <div className="flex flex-col h-screen bg-deep-black text-gray-200 font-sans">
            <header className="p-4 border-b border-gray-800 text-center">
                <h1 className="text-2xl font-bold text-white">DeepSeek AI</h1>
                <p className="text-sm text-gray-400">Powered by DeepSeek</p>
            </header>

            <main ref={chatLogRef} className="flex-1 overflow-y-auto">
                <div className="flex flex-col">
                    {messages.map((msg) => (
                        <ChatMessage key={msg.id} message={msg} />
                    ))}
                </div>
            </main>

            <footer className="p-4 md:p-6 border-t border-gray-800">
                {error && <div className="text-red-500 text-center mb-2">{error}</div>}
                <div className="max-w-3xl mx-auto">
                    <ChatInput onSendMessage={handleSendMessage} isLoading={isLoading} />
                </div>
            </footer>
        </div>
    );
};

export default App;