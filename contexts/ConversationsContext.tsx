import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode
} from 'react';
import {
  collection,
  query,
  where,
  getDocs,
  onSnapshot,
  addDoc,
  serverTimestamp,
  orderBy,
  doc,
  setDoc,
} from 'firebase/firestore';
import { db } from '../services/firebase';
import { UserProfile, Message, UserRole } from '../types';

interface Conversation {
  id: string; // The other user's UID
  otherUser: UserProfile;
  lastMessage: Message | null;
}

interface ConversationsContextType {
  users: UserProfile[];
  conversations: Conversation[];
  selectedConversation: Conversation | null;
  selectConversation: (userId: string) => void;
  messages: Message[];
  sendMessage: (text: string) => Promise<void>;
  loadingUsers: boolean;
  loadingConversations: boolean;
  loadingMessages: boolean;
}

const ConversationsContext = createContext<ConversationsContextType | undefined>(undefined);

export const useConversations = () => {
  const context = useContext(ConversationsContext);
  if (!context) {
    throw new Error('useConversations must be used within a ConversationsProvider');
  }
  return context;
};

interface ConversationsProviderProps {
  children: ReactNode;
  currentUser: UserProfile;
}

export const ConversationsProvider: React.FC<ConversationsProviderProps> = ({ children, currentUser }) => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);

  // Fetch all users (non-customers)
  useEffect(() => {
    const fetchUsers = async () => {
      setLoadingUsers(true);
      try {
        // FIX: Firestore doesn't allow multiple '!=' filters.
        // Query for allowed roles and filter out the current user on the client.
        const q = query(
          collection(db, 'users'),
          where('role', 'in', [UserRole.ADMIN, UserRole.ATTENDANT])
        );
        const querySnapshot = await getDocs(q);
        const usersList = querySnapshot.docs
          .map(doc => {
              const data = doc.data();
              return {
                  ...data,
                  createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(),
              } as UserProfile;
          })
          .filter(user => user.uid !== currentUser.uid); // Client-side filtering
          
        setUsers(usersList);
      } catch (error) {
        console.error("Error fetching users:", error);
      } finally {
        setLoadingUsers(false);
      }
    };
    fetchUsers();
  }, [currentUser.uid]);

  // For now, just a flat list of conversations with all other users.
  // A real app might fetch only existing conversations.
  useEffect(() => {
      if (loadingUsers || users.length === 0) return;
      setLoadingConversations(true);
      const convos: Conversation[] = users.map(user => ({
          id: user.uid,
          otherUser: user,
          lastMessage: null // Simplified for now
      }));
      setConversations(convos);
      setLoadingConversations(false);
  }, [users, loadingUsers]);


  const selectConversation = useCallback((userId: string) => {
    const conversation = conversations.find(c => c.id === userId);
    setSelectedConversation(conversation || null);
  }, [conversations]);

  // Fetch messages for the selected conversation
  useEffect(() => {
    if (!selectedConversation) {
      setMessages([]);
      return;
    }

    setLoadingMessages(true);
    const conversationId = [currentUser.uid, selectedConversation.id].sort().join('_');
    const messagesCollectionRef = collection(db, 'conversations', conversationId, 'messages');
    const q = query(messagesCollectionRef, orderBy('createdAt', 'asc'));

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const msgs = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      } as Message));
      setMessages(msgs);
      setLoadingMessages(false);
    }, (error) => {
        console.error("Error fetching messages:", error);
        setLoadingMessages(false);
    });

    return () => unsubscribe();
  }, [selectedConversation, currentUser.uid]);

  const sendMessage = async (text: string) => {
    if (!selectedConversation || !text.trim()) return;

    const conversationId = [currentUser.uid, selectedConversation.id].sort().join('_');
    
    // Create message
    await addDoc(collection(db, 'conversations', conversationId, 'messages'), {
      text,
      senderId: currentUser.uid,
      receiverId: selectedConversation.id,
      createdAt: serverTimestamp(),
    });

    // Also update/create the conversation doc for last message, etc.
    const conversationDocRef = doc(db, 'conversations', conversationId);
    await setDoc(conversationDocRef, {
        participants: [currentUser.uid, selectedConversation.id],
        lastMessage: text,
        lastUpdatedAt: serverTimestamp()
    }, { merge: true });
  };

  const value = {
    users,
    conversations,
    selectedConversation,
    selectConversation,
    messages,
    sendMessage,
    loadingUsers,
    loadingConversations,
    loadingMessages,
  };

  return (
    <ConversationsContext.Provider value={value}>
      {children}
    </ConversationsContext.Provider>
  );
};
