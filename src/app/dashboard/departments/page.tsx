"use client";

import * as React from "react";
import { Suspense } from "react";
import { Plus, Users, Shield, UserCheck, Crown, Briefcase } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { officerService } from "@/app/services/officer";
import { PositionType } from "@/app/types/officer";
import { OfficerTable } from "./officer-table";
import { CreateOfficerSheet } from "./create/create-form";

function StatCard({
  title,
  value,
  description,
  icon: Icon,
}: {
  title: string;
  value: string | number;
  description: string;
  icon: React.ElementType;
}) {
  return (
    <Card className="min-w-0">
      <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0 p-4 pb-2 sm:p-6 sm:pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="size-4 shrink-0 text-muted-foreground" />
      </CardHeader>
      <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
        <div className="text-2xl font-bold">{value}</div>
        <p className="text-xs text-muted-foreground">{description}</p>
      </CardContent>
    </Card>
  );
}

export default function OfficersDashboard() {
  const [createOpen, setCreateOpen] = React.useState(false);

  const { data: officers = [] } = useQuery({
    queryKey: ["officers"],
    queryFn: () => officerService.getAll(),
    staleTime: 60000,
  });

  const executiveCount = officers.filter(
    (o) => o.positionType === PositionType.EXECUTIVE,
  ).length;
  const nazimCount = officers.filter(
    (o) => o.positionType === PositionType.HEAD,
  ).length;
  const naibCount = officers.filter(
    (o) => o.positionType === PositionType.ASSISTANT,
  ).length;
  const activeCount = officers.filter((o) => {
    if (!o.tenureEnd) return true;
    return new Date(o.tenureEnd) > new Date();
  }).length;

  return (
    // No extra page padding: the dashboard layout's <main> already pads.
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Officers</h1>
          <p className="text-muted-foreground">
            Manage officers, their roles, and office assignments.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="sm:shrink-0">
          <Plus />
          Add Officer
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-5">
        <StatCard
          title="Total Officers"
          value={officers.length}
          description="Registered in system"
          icon={Users}
        />
        <StatCard
          title="Executive"
          value={executiveCount}
          description="State Qaid, Mut'amad"
          icon={Crown}
        />
        <StatCard
          title="Nazims (Heads)"
          value={nazimCount}
          description="Department heads"
          icon={Briefcase}
        />
        <StatCard
          title="Naibs (Assistants)"
          value={naibCount}
          description="Deputy officers"
          icon={Shield}
        />
        <StatCard
          title="Active Officers"
          value={activeCount}
          description="Currently serving"
          icon={UserCheck}
        />
      </div>

      {/* Table */}
      <Card>
        <CardHeader className="p-4 sm:p-6">
          <CardTitle>All Officers</CardTitle>
          <CardDescription>
            View and manage all registered officers.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
          <Suspense fallback={<div>Loading...</div>}>
            <OfficerTable onAddOfficer={() => setCreateOpen(true)} />
          </Suspense>
        </CardContent>
      </Card>

      <CreateOfficerSheet open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  );
}
