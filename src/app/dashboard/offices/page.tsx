"use client";
import { Suspense } from "react";
import { OfficeTable } from "./office-table";
// import { CreateOfficeDialog } from "./create-office-dialog";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useOffices } from "@/hooks/office/queries/useOffices";

export default function OfficeDashboard() {
  const router = useRouter();
  // function to navigate to /create
  function navigateToCreateOffice() {
    // navigate to create office page
    router.push("offices/create");
  }
  const { data } = useOffices({ page: 1, limit: 10 });
  const offices = data?.data ?? [];
  const totalOfficers = offices.reduce(
    (sum, office) => sum + office.totalOfficers,
    0
  );
  const avgOfficersPerOffice = offices.length
    ? Math.round(totalOfficers / offices.length)
    : 0;
  return (
    // No extra page padding: the dashboard layout's <main> already pads.
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Offices</h1>
          <p className="text-muted-foreground">
            Manage and monitor all office locations and their officers.
          </p>
        </div>
        {/* <CreateOfficeDialog /> */}
        {/* button to navigate to create an office */}
        <Button onClick={navigateToCreateOffice} size="lg" className="sm:shrink-0">
          <Plus className="mr-2 h-4 w-4" />
          Create Office
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Offices</CardTitle>
          </CardHeader>

          <CardContent>
            <div className="text-2xl font-bold">{offices.length}</div>
            <p className="text-xs text-muted-foreground">
              +{offices.length} from last month
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Officers
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalOfficers}</div>
            <p className="text-xs text-muted-foreground">+12 from last month</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Average Officers per Office
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{avgOfficersPerOffice}</div>
            <p className="text-xs text-muted-foreground">+2 from last month</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="p-4 sm:p-6">
          <CardTitle>Office Locations</CardTitle>
          <CardDescription>
            A list of all offices and their key information.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-4 pt-0 sm:p-6 sm:pt-0">
          <Suspense fallback={<div>Loading...</div>}>
            <OfficeTable />
          </Suspense>
        </CardContent>
      </Card>
    </div>
  );
}
