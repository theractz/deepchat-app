'use client';

import { useEffect, useRef } from 'react';
import MessageBubble from './MessageBubble';
import TypingIndicator from './TypingIndicator';
import Welcome from './Welcome';

export default function MessageList({
  messages,
  isTyping,
  loggedIn,
  authReady,
  loggingIn,
  onLogin,
  onStarter,
}) {
  const containerRef = useRef(null);
  const bottomRef = useRef(null);
  const shouldAutoScroll = useRef(true);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    const onScroll = () => {
      shouldAutoScroll.current =
        container.scrollHeight - container.scrollTop - container.clientHeight < 120;
    };
    container.addEventListener('scroll', onScroll, { passive: true });
    return () => container.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (shouldAutoScroll.current) {
      bottomRef.current?.scrollIntoView({ block: 'end' });
    }
  }, [messages, isTyping]);

  const empty = messages.length === 0 && !isTyping;

  return (
    <div
      ref={containerRef}
      className="flex-1 overflow-y-auto overscroll-contain px-4 py-6 sm:px-6 lg:px-10"
    >
      <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col gap-6">
        {empty ? (
          <Welcome
            loggedIn={loggedIn}
            authReady={authReady}
            loggingIn={loggingIn}
            onLogin={onLogin}
            onStarter={onStarter}
          />
        ) : (
          messages.map((message, index) => (
            <MessageBubble key={message.id ?? `m-${index}`} message={message} />
          ))
        )}
        {isTyping ? <TypingIndicator /> : null}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
