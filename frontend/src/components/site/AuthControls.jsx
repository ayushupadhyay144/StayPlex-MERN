import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';

import {
    ArrowLeft,
    ArrowRight,
    Eye,
    EyeOff,
    LockKeyhole,
    Mail,
    Phone,
    UserRound,
    LoaderCircle,
    LogIn,
    UserPlus,
    KeyRound
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';

export function SignInButtons({
    callbackURL = '/',
    className = 'flex gap-2'
}) {

    const { t } = useTranslation();

    return (
        <div className={className}>

            <Button
                asChild
                variant="outline"
                className="gap-2 rounded-xl border-primary/30 px-4 font-semibold text-primary transition hover:bg-primary/10"
            >
                <Link to={'/sign-in?next=' + encodeURIComponent(callbackURL)}>

                    <LogIn className="hidden size-4 sm:block" />

                    {t('nav.login')}

                </Link>
            </Button>

            <Button
                asChild
                className="gap-2 rounded-xl px-4 font-semibold shadow-sm transition hover:shadow-md"
            >
                <Link
                    to={
                        '/sign-in?mode=register&next=' +
                        encodeURIComponent(callbackURL)
                    }
                >

                    <UserPlus className="hidden size-4 sm:block" />

                    {t('nav.register')}

                </Link>
            </Button>

        </div>
    );
}

const modeContent = {

    login: {
        title: 'Welcome back',
        description: 'Sign in to manage your stays and reservations.',
        button: 'Sign in'
    },

    register: {
        title: 'Create your account',
        description: 'Join StayPlex and discover your next stay.',
        button: 'Send verification code'
    },

    verify: {
        title: 'Verify your email',
        description: 'Enter the verification code sent to your email.',
        button: 'Verify account'
    },

    forgot: {
        title: 'Forgot password?',
        description: 'Enter your registered email to reset your password.',
        button: 'Send reset code'
    },

    reset: {
        title: 'Create a new password',
        description: 'Enter your email code and choose a new password.',
        button: 'Reset password'
    }
};

export function AuthForm({ next = '/' }) {

    const [params] = useSearchParams();

    const requestedMode = params.get('mode');

    const initialMode =
        requestedMode === 'register'
            ? 'register'
            : requestedMode === 'forgot'
                ? 'forgot'
                : 'login';

    const [mode, setMode] = useState(initialMode);

    const [showPassword, setShowPassword] = useState(false);

    const [form, setForm] = useState({
        name: '',
        email: '',
        phone: '',
        password: '',
        emailOtp: ''
    });

    const [message, setMessage] = useState('');
    const [isError, setIsError] = useState(false);
    const [busy, setBusy] = useState(false);

    const nav = useNavigate();
    const qc = useQueryClient();

    useEffect(() => {

        setMode(initialMode);
        setMessage('');
        setIsError(false);
        setShowPassword(false);

    }, [initialMode]);

    function changeMode(value) {

        setMode(value);
        setMessage('');
        setIsError(false);
        setShowPassword(false);

    }

    function field(
        key,
        label,
        type,
        placeholder,
        Icon,
        autoComplete
    ) {

        return (
            <label className="block text-left">

                <span className="mb-2 block text-sm font-medium">
                    {label}
                </span>

                <div className="relative">

                    <Icon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                    <Input
                        type={
                            type === 'password' && showPassword
                                ? 'text'
                                : type
                        }

                        autoComplete={autoComplete}

                        required

                        placeholder={placeholder}

                        value={form[key]}

                        onChange={e =>
                            setForm(previous => ({
                                ...previous,
                                [key]: e.target.value
                            }))
                        }

                        className={
                            'h-12 rounded-xl bg-background pl-10 text-sm ' +
                            (type === 'password' ? 'pr-11' : '')
                        }
                    />

                    {type === 'password' && (

                        <button
                            type="button"

                            aria-label={
                                showPassword
                                    ? 'Hide password'
                                    : 'Show password'
                            }

                            onClick={() =>
                                setShowPassword(!showPassword)
                            }

                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >

                            {showPassword ? (
                                <EyeOff className="size-4" />
                            ) : (
                                <Eye className="size-4" />
                            )}

                        </button>

                    )}

                </div>

            </label>
        );
    }

    async function submit(e) {

        e.preventDefault();

        if (busy) return;

        setBusy(true);
        setMessage('');
        setIsError(false);

        try {

            const endpoints = {
                register: '/auth/register',
                verify: '/auth/verify',
                forgot: '/auth/forgot',
                reset: '/auth/reset',
                login: '/auth/login'
            };

            const r = await api(
                endpoints[mode],
                'POST',
                form
            );

            if (r.error) {

                setIsError(true);
                setMessage(r.error.message);
                return;

            }

            if (mode === 'register') {

                setMode('verify');

                setMessage(
                    r.data?.message ||
                    'Verification code sent to your email.'
                );

                return;
            }

            if (mode === 'forgot') {

                setMode('reset');

                setMessage(
                    r.data?.message ||
                    'Check your email for the reset code.'
                );

                return;
            }

            if (mode === 'reset') {

                setMode('login');

                setForm(previous => ({
                    ...previous,
                    password: '',
                    emailOtp: ''
                }));

                setMessage(
                    'Password changed successfully. Please sign in.'
                );

                return;
            }

            await qc.invalidateQueries({
                queryKey: ['session']
            });

            const destination =
                typeof next === 'string' &&
                next.startsWith('/') &&
                !next.startsWith('//') &&
                !next.includes('\\') &&
                !['/dashboard', '/account'].includes(
                    next.split(/[?#]/)[0]
                )
                    ? next
                    : '/';

            nav(destination, { replace: true });

        } catch {

            setIsError(true);
            setMessage('Something went wrong. Please try again.');

        } finally {

            setBusy(false);

        }
    }

    const content = modeContent[mode];

    return (
        <div className="mt-6 text-left">

            {['login', 'register'].includes(mode) && (

                <div className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">

                    <button
                        type="button"
                        onClick={() => changeMode('login')}
                        className={
                            'rounded-lg py-2.5 text-sm font-semibold transition ' +
                            (mode === 'login'
                                ? 'bg-card text-primary shadow-sm'
                                : 'text-muted-foreground')
                        }
                    >
                        Sign in
                    </button>

                    <button
                        type="button"
                        onClick={() => changeMode('register')}
                        className={
                            'rounded-lg py-2.5 text-sm font-semibold transition ' +
                            (mode === 'register'
                                ? 'bg-card text-primary shadow-sm'
                                : 'text-muted-foreground')
                        }
                    >
                        Register
                    </button>

                </div>
            )}

            <div className="mb-6">

                <h2 className="text-2xl font-bold">
                    {content.title}
                </h2>

                <p className="mt-2 text-sm text-muted-foreground">
                    {content.description}
                </p>

            </div>

            <form
                onSubmit={submit}
                className="space-y-4"
            >

                {mode === 'register' && field(
                    'name',
                    'Full name',
                    'text',
                    'Enter your full name',
                    UserRound,
                    'name'
                )}

                {field(
                    'email',
                    'Email address',
                    'email',
                    'Enter your email',
                    Mail,
                    'email'
                )}

                {mode === 'register' && field(
                    'phone',
                    'Mobile number',
                    'tel',
                    '+91 98765 43210',
                    Phone,
                    'tel'
                )}

                {!['verify', 'forgot'].includes(mode) && field(
                    'password',
                    mode === 'reset' ? 'New password' : 'Password',
                    'password',
                    'Enter your password',
                    LockKeyhole,
                    mode === 'login'
                        ? 'current-password'
                        : 'new-password'
                )}

                {['verify', 'reset'].includes(mode) && field(
                    'emailOtp',
                    'Email verification code',
                    'text',
                    'Enter 6-digit code',
                    KeyRound,
                    'one-time-code'
                )}

                {mode === 'login' && (

                    <div className="text-right">

                        <button
                            type="button"
                            onClick={() => changeMode('forgot')}
                            className="text-sm font-medium text-primary hover:underline"
                        >
                            Forgot password?
                        </button>

                    </div>
                )}

                {message && (

                    <div
                        role="status"
                        className={
                            'rounded-xl border p-3 text-sm ' +
                            (isError
                                ? 'border-destructive/20 bg-destructive/10 text-destructive'
                                : 'border-primary/20 bg-primary/5 text-primary')
                        }
                    >
                        {message}
                    </div>
                )}

                <Button
                    type="submit"
                    disabled={busy}
                    className="h-12 w-full gap-2 rounded-xl font-semibold shadow-sm"
                >

                    {busy ? (

                        <>
                            <LoaderCircle className="size-4 animate-spin" />
                            Please wait...
                        </>

                    ) : (

                        <>
                            {content.button}
                            <ArrowRight className="size-4" />
                        </>

                    )}

                </Button>

            </form>

            <div className="mt-6 border-t pt-5 text-center text-sm">

                {mode === 'login' ? (

                    <>
                        <span className="text-muted-foreground">
                            New to StayPlex?{' '}
                        </span>

                        <button
                            type="button"
                            onClick={() => changeMode('register')}
                            className="font-semibold text-primary hover:underline"
                        >
                            Create an account
                        </button>
                    </>

                ) : (

                    <button
                        type="button"
                        onClick={() => changeMode('login')}
                        className="inline-flex items-center gap-2 font-semibold text-primary hover:underline"
                    >

                        <ArrowLeft className="size-4" />

                        Back to sign in

                    </button>

                )}

                {['login', 'register'].includes(mode) && (

                    <div className="mt-3">

                        <button
                            type="button"
                            onClick={() => changeMode('verify')}
                            className="text-xs text-muted-foreground hover:text-primary"
                        >
                            Already have a verification code?
                        </button>

                    </div>
                )}

            </div>

        </div>
    );
}