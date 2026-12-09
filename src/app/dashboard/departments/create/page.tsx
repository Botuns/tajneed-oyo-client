"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { CreateOfficerForm } from "./create-form";

// Deep link / refresh target; the Officers list opens the same form in a sheet.
export default function CreateOfficerPage() {
    const router = useRouter();

    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" asChild className="shrink-0">
                    <Link href="/dashboard/departments" aria-label="Back to officers">
                        <ArrowLeft className="size-4" />
                    </Link>
                </Button>
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">Add Officer</h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Register a new officer in the system
                    </p>
                </div>
            </div>
            <div className="mx-auto max-w-2xl">
                <CreateOfficerForm
                    onSuccess={() => router.push("/dashboard/departments")}
                    onCancel={() => router.back()}
                />
            </div>
        </div>
    );
}
