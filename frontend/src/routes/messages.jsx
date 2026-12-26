import { useState, useEffect, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { useUser } from '@/lib/app-state';
import { api, get } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { Send, MessageCircle } from 'lucide-react';

export default function Messages() {

    const { user, isPending } = useUser();

    const [params, setParams] = useSearchParams();

    const [message, setMessage] = useState('');
    const [sending, setSending] = useState(false);

    const chatRef = useRef(null);

    const conversations = useQuery({
        queryKey: ['conversations', user?.id],
        queryFn: () => get('/me/conversations'),
        enabled: !!user,
        refetchInterval: 10000
    });

    const selectedId =
        params.get('conversation') ||
        conversations.data?.[0]?.id;

    const active = conversations.data?.find(
        item => item.id === selectedId
    );

    const messages = useQuery({
        queryKey: ['messages', user?.id, selectedId],
        queryFn: () => get(
            `/me/conversations/${selectedId}/messages`
        ),
        enabled: !!user && !!active,
        refetchInterval: 5000
    });

    const latestId = messages.data?.at(-1)?.id;

    useEffect(() => {

        if (chatRef.current) {
            chatRef.current.scrollTop =
                chatRef.current.scrollHeight;
        }

    }, [selectedId, latestId]);

    async function sendMessage(e) {

        e.preventDefault();

        if (!message.trim() || sending || !active) return;

        setSending(true);

        try {

            const r = await api(
                `/me/conversations/${selectedId}/messages`,
                'POST',
                { body: message.trim() }
            );

            if (r.error) {
                toast.error(r.error.message);
            } else {

                setMessage('');

                await messages.refetch();
                await conversations.refetch();

            }

        } finally {
            setSending(false);
        }
    }

    if (isPending) {
        return <p className="p-6">Loading...</p>;
    }

    if (!user) {
        return (
            <div className="container-page py-20">
                Please <Link
                    to="/sign-in?next=%2Fmessages"
                    className="underline"
                >
                    sign in
                </Link> to use messages.
            </div>
        );
    }

    return (
        <div className="container-page py-8">

            <h1 className="mb-6 flex items-center gap-2 text-2xl font-bold">
                <MessageCircle />
                Messages
            </h1>

            <div className="grid overflow-hidden rounded-2xl border bg-card md:grid-cols-[280px_minmax(0,1fr)]">

                {/* Conversation list */}
                <aside className="max-h-60 overflow-y-auto border-b p-3 md:max-h-[65vh] md:border-b-0 md:border-r">

                    <h2 className="mb-3 font-semibold">
                        Conversations
                    </h2>

                    {conversations.isLoading ? (
                        <p>Loading...</p>
                    ) : conversations.error ? (
                        <p>{conversations.error.message}</p>
                    ) : !conversations.data?.length ? (
                        <p className="text-sm text-muted-foreground">
                            No conversations yet.
                        </p>
                    ) : (
                        conversations.data.map(item => (

                            <button
                                key={item.id}
                                type="button"
                                disabled={sending}
                                onClick={() => {
                                    setMessage('');
                                    setParams({ conversation: item.id });
                                }}
                                className={`mb-2 w-full rounded-xl p-3 text-left transition-colors ${
                                    selectedId === item.id
                                        ? 'bg-primary text-primary-foreground'
                                        : 'hover:bg-muted'
                                }`}
                            >

                                <p className="truncate font-semibold">
                                    {item.other_user?.name || 'User'}
                                </p>

                                <p className="truncate text-xs">
                                    {item.property?.title}
                                </p>

                            </button>

                        ))
                    )}

                </aside>

                {/* Chat window */}
                <section className="flex min-h-[55vh] min-w-0 flex-col">

                    {active ? (

                        <>

                            <div className="border-b p-4">

                                <h2 className="font-semibold">
                                    {active.other_user?.name || 'User'}
                                </h2>

                                <p className="text-sm text-muted-foreground">
                                    {active.property?.title}
                                </p>

                            </div>

                            <div
                                ref={chatRef}
                                className="h-[48vh] space-y-3 overflow-y-auto p-4"
                            >

                                {messages.isLoading ? (
                                    <p>Loading messages...</p>
                                ) : messages.error ? (
                                    <p>{messages.error.message}</p>
                                ) : !messages.data?.length ? (
                                    <p className="text-center text-sm text-muted-foreground">
                                        Start your conversation.
                                    </p>
                                ) : (
                                    messages.data.map(item => (

                                        <div
                                            key={item.id}
                                            className={`flex ${
                                                item.sender_id === user.id
                                                    ? 'justify-end'
                                                    : 'justify-start'
                                            }`}
                                        >

                                            <div className={`max-w-[85%] rounded-2xl px-4 py-2 ${
                                                item.sender_id === user.id
                                                    ? 'bg-primary text-primary-foreground'
                                                    : 'bg-muted'
                                            }`}>

                                                <p className="whitespace-pre-wrap break-all text-sm">
                                                    {item.body}
                                                </p>

                                                <p className="mt-1 text-right text-[10px] opacity-70">
                                                    {new Date(item.created_at)
                                                        .toLocaleTimeString('en-IN', {
                                                            hour: '2-digit',
                                                            minute: '2-digit'
                                                        })}
                                                </p>

                                            </div>

                                        </div>

                                    ))
                                )}

                            </div>

                            <form
                                onSubmit={sendMessage}
                                className="flex gap-2 border-t p-3"
                            >

                                <Input
                                    value={message}
                                    onChange={e => setMessage(e.target.value)}
                                    placeholder="Type a message..."
                                    maxLength={1000}
                                    disabled={sending}
                                />

                                <Button
                                    type="submit"
                                    size="icon"
                                    disabled={sending || !message.trim()}
                                    aria-label="Send message"
                                >
                                    <Send size={18} />
                                </Button>

                            </form>

                        </>

                    ) : (

                        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center text-muted-foreground">

                            <MessageCircle size={48} />

                            <p>Select a conversation to start chatting.</p>

                        </div>

                    )}

                </section>

            </div>

        </div>
    );
}