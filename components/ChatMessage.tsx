
import React from 'react';
import type { Message } from '../types';
import { Sender } from '../types';

interface ChatMessageProps {
  message: Message;
}

const UserIcon: React.FC = () => (
    <div className="w-8 h-8 rounded-full bg-accent-blue flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
        U
    </div>
);

const ModelIcon: React.FC = () => (
    <div className="w-8 h-8 rounded-full bg-gray-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
        AI
    </div>
);

const ChatMessage: React.FC<ChatMessageProps> = ({ message }) => {
  const isUser = message.sender === Sender.User;

  const containerClasses = `flex items-start gap-4 p-4 md:p-6 ${isUser ? '' : 'bg-deep-gray'}`;
  
  return (
    <div className={containerClasses}>
      <div className="flex-shrink-0">
        {isUser ? <UserIcon /> : <ModelIcon />}
      </div>
      <div className="prose prose-invert max-w-none w-full text-gray-300">
         {/* Using a div with whitespace-pre-wrap to render newlines correctly */}
        <div className="whitespace-pre-wrap font-sans">{message.text}</div>
      </div>
    </div>
  );
};

export default ChatMessage;
