import React, { useState } from "react";
import { useLocation, Navigate } from "react-router-dom";
import { ChatSidebar } from "@/components/chat/ChatSidebar";
import { ChatWindow } from "@/components/chat/ChatWindow";
import { cn } from "@/lib/utils";
import { useAppSelector } from "@/store/hooks";
import { useSocket } from "@/hooks/useSocket";
import { useConversationsQuery, useConversationMessagesQuery } from "@/hooks/queries/useAdminQuery";
import { useChatStore } from "@/store/useChatStore";
import { useEffect } from "react";

export const ChatPage: React.FC = () => {
  const [showMobileChat, setShowMobileChat] = useState(false);
  const location = useLocation();
  const { user } = useAppSelector((state) => state.auth);
  const isDashboard = location.pathname.startsWith("/dashboard");
  const hydrateConversations = useChatStore((s) => s.hydrateConversations);
  const hydrateMessages = useChatStore((s) => s.hydrateMessages);
  const activeConversationId = useChatStore((s) => s.activeConversationId);
  const { data: conversations } = useConversationsQuery(user?.role !== "admin");
  const { data: messages } = useConversationMessagesQuery(activeConversationId);

  useSocket();

  useEffect(() => {
    if (conversations) hydrateConversations(conversations);
  }, [conversations, hydrateConversations]);

  useEffect(() => {
    if (activeConversationId && messages) hydrateMessages(activeConversationId, messages);
  }, [activeConversationId, messages, hydrateMessages]);

  if (user?.role === "admin") {
    return <Navigate to="/admin" replace />;
  }

  return (
    <div
      className={cn(
        "w-full h-full flex flex-col overflow-hidden p-3 sm:p-5",
        isDashboard ? "h-[calc(100vh-85px)]" : "container mx-auto h-[calc(100vh-5.5rem)]"
      )}
    >
      <div className="h-full border rounded-2xl overflow-hidden bg-card shadow-xl flex w-full relative">
        {/* Desktop View: Sidebar + Chat Window */}
        <div className="hidden md:flex w-80 lg:w-96 shrink-0 h-full overflow-hidden border-r">
          <ChatSidebar className="w-full h-full" />
        </div>

        <div className="hidden md:flex flex-1 h-full overflow-hidden">
          <ChatWindow />
        </div>

        {/* Mobile View: Toggle Sidebar or Active Window */}
        <div className="flex md:hidden w-full h-full overflow-hidden">
          {!showMobileChat ? (
            <ChatSidebar
              className="w-full h-full"
              onSelectConversation={() => setShowMobileChat(true)}
            />
          ) : (
            <ChatWindow onBack={() => setShowMobileChat(false)} />
          )}
        </div>
      </div>
    </div>
  );
};

export default ChatPage;
