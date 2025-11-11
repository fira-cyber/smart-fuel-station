import React, { useState, useEffect, useRef } from 'react';
import { useConversations } from '../../contexts/ConversationsContext';
import LoadingSpinner from '../common/LoadingSpinner';
import { UserProfile, Message } from '../../types';

const MessagesPage: React.FC = () => {
  const { 
    conversations, 
    selectedConversation, 
    selectConversation,
    loadingConversations 
  } = useConversations();

  return (
    <div className="h-[calc(100vh-128px)] flex bg-slate-800/50 rounded-2xl border border-slate-700/50 shadow-lg overflow-hidden">
      {/* Sidebar with conversations */}
      <aside className="w-1/3 border-r border-slate-700/50 flex flex-col">
        <header className="p-4 border-b border-slate-700/50">
          <h2 className="text-xl font-bold text-slate-100">Conversations</h2>
          {/* Search bar could go here */}
        </header>
        <div className="flex-1 overflow-y-auto">
          {loadingConversations ? (
             <div className="flex justify-center items-center h-full"><LoadingSpinner /></div>
          ) : (
            conversations.map(convo => (
              <ConversationItem 
                key={convo.id}
                user={convo.otherUser}
                isSelected={selectedConversation?.id === convo.id}
                onClick={() => selectConversation(convo.id)}
              />
            ))
          )}
        </div>
      </aside>

      {/* Main chat window */}
      <main className="w-2/3 flex flex-col">
        {selectedConversation ? (
          <ChatWindow conversation={selectedConversation} />
        ) : (
          <div className="flex-1 flex flex-col justify-center items-center text-center text-slate-400">
            <MessagesIconLarge />
            <h3 className="text-xl font-semibold mt-4">Select a Conversation</h3>
            <p>Choose a user from the list to start chatting.</p>
          </div>
        )}
      </main>
    </div>
  );
};

// --- Sub-components ---

const UserAvatar = ({ name }: { name: string }) => {
    const initial = name ? name.charAt(0).toUpperCase() : '?';
    const colors = ['bg-indigo-500', 'bg-cyan-500', 'bg-emerald-500', 'bg-amber-500', 'bg-rose-500'];
    const color = colors[name.charCodeAt(0) % colors.length];
    return (
        <div className={`w-12 h-12 rounded-full flex-shrink-0 ${color} flex items-center justify-center`}>
            <span className="text-white font-bold text-xl">{initial}</span>
        </div>
    );
};

const ConversationItem: React.FC<{
  user: UserProfile;
  isSelected: boolean;
  onClick: () => void;
}> = ({ user, isSelected, onClick }) => (
  <button 
    onClick={onClick}
    className={`w-full flex items-center space-x-4 p-4 text-left transition-colors ${
      isSelected ? 'bg-indigo-600/30' : 'hover:bg-slate-700/50'
    }`}
  >
    <UserAvatar name={user.name} />
    <div className="flex-1">
      <p className={`font-semibold ${isSelected ? 'text-white' : 'text-slate-200'}`}>{user.name}</p>
      <p className="text-sm text-slate-400 capitalize">{user.role}</p>
    </div>
  </button>
);


const ChatWindow: React.FC<{ conversation: any }> = ({ conversation }) => {
  const { messages, sendMessage, loadingMessages } = useConversations();
  const [newMessage, setNewMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(scrollToBottom, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newMessage.trim()) {
      await sendMessage(newMessage);
      setNewMessage('');
    }
  };

  return (
    <>
      {/* Chat Header */}
      <header className="flex items-center space-x-4 p-4 border-b border-slate-700/50">
        <UserAvatar name={conversation.otherUser.name} />
        <div>
            <h3 className="text-lg font-bold text-slate-100">{conversation.otherUser.name}</h3>
            <p className="text-sm text-slate-400 capitalize">{conversation.otherUser.role}</p>
        </div>
      </header>

      {/* Messages */}
      <div className="flex-1 p-6 overflow-y-auto space-y-4">
        {loadingMessages ? (
          <div className="flex justify-center items-center h-full"><LoadingSpinner /></div>
        ) : (
          messages.map((msg, index) => (
            <MessageItem key={index} message={msg} isSender={msg.senderId !== conversation.id} />
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <footer className="p-4 border-t border-slate-700/50">
        <form onSubmit={handleSendMessage} className="flex space-x-3">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            className="flex-1 px-4 py-3 rounded-lg bg-slate-700 border border-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-200"
            placeholder="Type a message..."
          />
          <button
            type="submit"
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold p-3 rounded-lg focus:outline-none focus:shadow-outline transition duration-300 disabled:bg-indigo-400 flex items-center justify-center"
            disabled={!newMessage.trim()}
          >
            <SendIcon />
          </button>
        </form>
      </footer>
    </>
  );
};

const MessageItem: React.FC<{message: Message, isSender: boolean}> = ({message, isSender}) => {
    return (
        <div className={`flex items-end gap-2 ${isSender ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-md px-4 py-3 rounded-2xl ${
                isSender 
                    ? 'bg-indigo-600 text-white rounded-br-none' 
                    : 'bg-slate-600 text-slate-200 rounded-bl-none'
            }`}>
                <p>{message.text}</p>
                <p className={`text-xs mt-1 text-right ${isSender ? 'text-indigo-200' : 'text-slate-400'}`}>
                    {message.createdAt?.toDate ? message.createdAt.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                </p>
            </div>
        </div>
    );
};

const MessagesIconLarge = () => <svg className="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>;
const SendIcon = () => <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.428A1 1 0 0010 16.57l5.308.235a1 1 0 00.986-.986V5.42a1 1 0 00-1.409-1.169l-14-7z" clipRule="evenodd" /></svg>;


export default MessagesPage;
