"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { CreateOfficeForm } from "@/components/create-office-form";

// Deep link / refresh target; the Offices list opens the same form in a sheet.
export default function CreateOfficePage() {
  const router = useRouter();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild className="shrink-0">
          <Link href="/dashboard/offices" aria-label="Back to offices">
            <ArrowLeft className="size-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Create New Office
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Set up a new office or department in OYO ILAQA (Amila)
          </p>
        </div>
      </div>
      <div className="mx-auto max-w-2xl">
        <CreateOfficeForm
          onSuccess={() => router.push("/dashboard/offices")}
          onCancel={() => router.back()}
        />
      </div>
    </div>
  );
}
