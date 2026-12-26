import type { Metadata } from "next";
import { Checker } from "@/components/checker";
import { AuthProvider } from "@/lib/auth-context";

export const metadata: Metadata = { title: "Check a story" };

export default function CheckPage() {
  return (
    <AuthProvider>
      <Checker />
    </AuthProvider>
  );
}
