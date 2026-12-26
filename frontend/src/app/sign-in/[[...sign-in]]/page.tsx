import { SignIn } from "@clerk/nextjs";
import Link from "next/link";

export default function SignInPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold">Welcome Back</h1>
        </div>

        <div className="rounded-2xl border p-6">
          <SignIn
            routing="path"
            path="/sign-in"
            signUpUrl="/sign-up"
            fallbackRedirectUrl="/"
            />
        </div>
        <p className="text-center text-xs text-muted-foreground">New here?
            <Link className="font-medium text-primary hover:text-primary/90" href="/sign-up">Sign Up</Link>
        </p>
      </div>
    </main>
  );
}