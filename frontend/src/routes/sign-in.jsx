import { useSearch } from "@/lib/router";
import { Link } from "@/lib/router";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/site/Logo";
import { AuthForm } from "@/components/site/AuthControls";
import { useAppState, useUser } from "@/lib/app-state";
export default SignInPage;
function SignInPage() {
    const s = useSearch();
    const { lang } = useAppState();
    const { user } = useUser();
    const next = s.next && s.next.startsWith("/") && !s.next.startsWith("//") ? s.next : "/dashboard";
    return (<div className="container-page flex justify-center py-20">
      <div className="w-full max-w-md rounded-3xl border bg-card p-8 text-center shadow-soft">
        <Logo className="justify-center"/>
        <h1 className="mt-6 text-2xl font-semibold">{user ? "You are signed in" : "Welcome to StayPlex"}</h1>
        {s.error && (<p role="alert" className="mt-4 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
            Sign-in did not complete. {s.error_description ?? (s.error === "access_denied" ? "This account is not allowed to sign in." : "Please try again.")}
          </p>)}
        {user ? (<Button asChild className="mt-6 rounded-full"><Link to="/dashboard">Go to my dashboard</Link></Button>) : (<>
            <p className="mt-2 text-sm text-muted-foreground">Sign in with your email and password, or create an account.</p>
            <AuthForm next={next}/>
          </>)}
      </div>
    </div>);
}
