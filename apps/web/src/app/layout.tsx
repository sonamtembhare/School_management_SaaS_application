
import type { Metadata } from "next";
import { StoreProvider } from "@/store/provider";
import { AppShell } from "@/components/layout/app-shell";
import "./globals.css";
import { Figtree } from "next/font/google";
import { cn } from "@/lib/utils";

const figtree = Figtree({subsets:['latin'],variable:'--font-sans'});

export const metadata: Metadata = {
    title: "School Management SaaS",
    description: "School Management System",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" className={cn("font-sans", figtree.variable)}>
            <body>
                <StoreProvider>
                    <AppShell>{children}</AppShell>
                </StoreProvider>
            </body>
        </html>
    );
}
