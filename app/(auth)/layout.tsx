import { Back } from "@/components/back";
import { AuthProvider } from "@/lib/auth-context";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <main className="narrow body">
        <Back />
        {children}
      </main>
    </AuthProvider>
  );
}
