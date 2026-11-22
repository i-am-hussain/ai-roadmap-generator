import { SignUp } from "@clerk/nextjs";
import { Suspense } from "react";

export default function SignUpPage() {
  return (
    <div className="flex min-h-screen w-full items-center justify-center px-4 py-10">
      <Suspense>
        <SignUp />
      </Suspense>
    </div>
  );
}
