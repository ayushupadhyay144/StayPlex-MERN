import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, X, Send } from 'lucide-react';

const topics = [
    {
        label: 'Book a hotel',
        keywords: /hotel|booking|book|बुकिंग|होटल/i,
        reply: 'Search for a hotel, select your dates and submit a booking request. Once the owner confirms it, you can choose a payment option.',
        path: '/search?stay=short'
    },
    {
        label: 'Find a rental',
        keywords: /rental|rent|pg|flat|room|किराया|कमरा/i,
        reply: 'Explore PGs, rooms and flats. Select a property and submit a rental application to the owner.',
        path: '/search?stay=long'
    },
    {
        label: 'Cancellation & refund',
        keywords: /cancel|refund|रिफंड|कैंसिल/i,
        reply: 'Open My Bookings to request cancellation. Eligible refunds are processed manually by the owner after approval.',
        path: '/dashboard?tab=bookings'
    },
    {
        label: 'Payment help',
        keywords: /payment|upi|qr|receipt|पेमेंट/i,
        reply: 'Confirmed bookings may support UPI or Pay at Property. Submit the actual transaction reference for owner verification. Never share your UPI PIN or OTP.',
        path: '/dashboard?tab=bookings'
    },
    {
        label: 'Rental agreement',
        keywords: /agreement|contract|एग्रीमेंट/i,
        reply: 'Review your rental agreement in My Rentals. Accepted agreements can be downloaded as PDF documents.',
        path: '/dashboard?tab=rentals'
    },
    {
        label: 'List my property',
        keywords: /list|owner|property|प्रॉपर्टी/i,
        reply: 'Apply to become a property owner. After admin approval, you can add and manage your listings.',
        path: '/list-your-property'
    },
    {
        label: 'Account help',
        keywords: /login|password|register|otp|पासवर्ड/i,
        reply: 'Visit the sign-in page to login, register or reset your password using email verification.',
        path: '/sign-in'
    }
];

export default function StayPlexAssistant() {

    const [open, setOpen] = useState(false);
    const [input, setInput] = useState('');

    const [messages, setMessages] = useState([
        {
            role: 'assistant',
            text: 'Hello! Welcome to StayPlex. How can I help you today?'
        }
    ]);

    function sendMessage(value) {

        const message = value.trim();

        if (!message) return;

        const topic =
            topics.find(t =>
                t.label.toLowerCase() === message.toLowerCase()
            ) ||
            topics.find(t => t.keywords.test(message));

        const reply = topic || {
            reply: 'I can help with booking, rentals, payment, cancellation and property listing. For other questions, please contact support.',
            path: '/help'
        };

        setMessages(previous => [
            ...previous,
            {
                role: 'user',
                text: message
            },
            {
                role: 'assistant',
                text: reply.reply,
                path: reply.path
            }
        ]);

        setInput('');
    }

    return (
        <div className="fixed bottom-4 right-4 z-40 sm:bottom-6 sm:right-6">

            {!open ? (

                <button
                    type="button"
                    onClick={() => setOpen(true)}
                    aria-label="Open StayPlex assistant"
                    className="flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xl transition hover:scale-105"
                >
                    <MessageCircle size={26} />
                </button>

            ) : (

                <div className="flex h-[min(480px,75dvh)] w-[min(360px,calc(100vw-32px))] flex-col overflow-hidden rounded-2xl border bg-card shadow-2xl">

                    <header className="flex items-center justify-between bg-primary p-4 text-primary-foreground">

                        <div>
                            <h3 className="font-semibold">
                                StayPlex Assistant
                            </h3>

                            <p className="text-xs opacity-80">
                                Booking & rental support
                            </p>
                        </div>

                        <button
                            aria-label="Close assistant"
                            onClick={() => setOpen(false)}
                        >
                            <X size={20} />
                        </button>

                    </header>

                    <div
                        role="log"
                        aria-live="polite"
                        className="flex-1 space-y-3 overflow-y-auto p-3"
                    >

                        {messages.map((message, index) => (

                            <div
                                key={index}
                                className={
                                    message.role === 'user'
                                        ? 'ml-auto max-w-[85%] rounded-xl bg-primary p-3 text-sm text-primary-foreground'
                                        : 'mr-auto max-w-[90%] rounded-xl bg-secondary p-3 text-sm'
                                }
                            >

                                {message.text}

                                {message.path && (
                                    <Link
                                        to={message.path}
                                        onClick={() => setOpen(false)}
                                        className="mt-2 block font-medium underline"
                                    >
                                        Open relevant page →
                                    </Link>
                                )}

                            </div>

                        ))}

                        <div className="flex flex-wrap gap-2">

                            {topics.map(topic => (

                                <button
                                    key={topic.label}
                                    onClick={() => sendMessage(topic.label)}
                                    className="rounded-full border px-3 py-1.5 text-xs hover:bg-accent"
                                >
                                    {topic.label}
                                </button>

                            ))}

                        </div>

                    </div>

                    <form
                        onSubmit={e => {
                            e.preventDefault();
                            sendMessage(input);
                        }}
                        className="flex gap-2 border-t p-3"
                    >

                        <input
                            value={input}
                            onChange={e => setInput(e.target.value)}
                            placeholder="Ask a question..."
                            aria-label="Your question"
                            maxLength={300}
                            className="min-w-0 flex-1 rounded-lg border bg-background px-3 py-2 text-sm"
                        />

                        <button
                            type="submit"
                            disabled={!input.trim()}
                            aria-label="Send message"
                            className="rounded-lg bg-primary px-3 text-primary-foreground disabled:opacity-50"
                        >
                            <Send size={18} />
                        </button>

                    </form>

                </div>

            )}

        </div>
    );
}