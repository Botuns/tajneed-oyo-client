"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  MoreHorizontal,
  Search,
  Eye,
  Edit,
  Trash2,
  Shield,
  Mail,
  Phone,
  Plus,
  Users,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { EmptyState } from "@/components/empty-state";
import { toast } from "@/hooks/use-toast";
import { errorMessage } from "@/lib/form-errors";
import { positionBadgeClasses } from "@/lib/badge-styles";
import { officerService } from "@/app/services/officer";
import { officeService } from "@/app/services/office";
import {
  IOfficer,
  getOfficerFullName,
  getOfficerInitials,
  getPositionTypeLabel,
} from "@/app/types/officer";
import { cn } from "@/lib/utils";
import { EditOfficerSheet } from "./[id]/edit/edit-form";

export function OfficerTable({ onAddOfficer }: { onAddOfficer?: () => void }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [search, setSearch] = React.useState("");
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [officerToDelete, setOfficerToDelete] = React.useState<IOfficer | null>(
    null,
  );
  // Kept after the sheet closes so its content doesn't blank mid-animation.
  const [officerToEdit, setOfficerToEdit] = React.useState<IOfficer | null>(
    null,
  );
  const [editOpen, setEditOpen] = React.useState(false);

  const {
    data: officers = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["officers"],
    queryFn: () => officerService.getAll(),
    staleTime: 60000,
  });

  const { data: officesData } = useQuery({
    queryKey: ["offices"],
    queryFn: () => officeService.getAll({ page: 1, limit: 100 }),
    staleTime: 60000,
  });
  const offices = officesData?.data ?? [];

  const deleteMutation = useMutation({
    mutationFn: (officer: IOfficer) => officerService.delete(officer._id),
    onSuccess: (_data, officer) => {
      queryClient.invalidateQueries({ queryKey: ["officers"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setDeleteDialogOpen(false);
      setOfficerToDelete(null);
      toast({ title: `${getOfficerFullName(officer)} deleted` });
    },
    onError: (error) => {
      toast({
        title: "Couldn't delete officer",
        description: errorMessage(error),
        variant: "destructive",
      });
    },
  });

  const getOfficeName = (id: string) => {
    const office = offices.find((o) => o._id === id);
    return office?.name || "";
  };

  const filteredOfficers = officers.filter((officer) => {
    if (!search) return true;
    const searchLower = search.toLowerCase();
    const name = getOfficerFullName(officer).toLowerCase();
    return (
      name.includes(searchLower) ||
      officer.email?.toLowerCase().includes(searchLower) ||
      officer.uniqueCode?.toLowerCase().includes(searchLower) ||
      officer.position?.toLowerCase().includes(searchLower) ||
      officer.dila?.toLowerCase().includes(searchLower)
    );
  });

  const handleView = (id: string) =>
    router.push(`/dashboard/departments/${id}`);
  const handleEdit = (officer: IOfficer) => {
    setOfficerToEdit(officer);
    setEditOpen(true);
  };
  const handleDeleteClick = (officer: IOfficer) => {
    setOfficerToDelete(officer);
    setDeleteDialogOpen(true);
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4">
            <Skeleton className="size-10 rounded-full" />
            <Skeleton className="h-4 w-[200px]" />
            <Skeleton className="h-4 w-[150px]" />
          </div>
        ))}
      </div>
    );
  }

  if (isError && officers.length === 0) {
    return (
      <EmptyState
        icon={AlertCircle}
        title="Couldn't load officers"
        description="Check your connection and try again."
        action={
          <Button variant="outline" onClick={() => refetch()}>
            Retry
          </Button>
        }
      />
    );
  }

  if (officers.length === 0) {
    return (
      <EmptyState
        icon={Users}
        title="No officers yet"
        description="Add the Amila and Dila Qaids so they can be invited to meetings and checked in."
        action={
          onAddOfficer && (
            <Button onClick={onAddOfficer}>
              <Plus />
              Add Officer
            </Button>
          )
        }
      />
    );
  }

  return (
    <>
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search officers by name, email, or code..."
              className="pl-8"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Officer</TableHead>
                {/* Secondary columns appear as width allows; below that their
                    key values are shown under the officer's name. */}
                <TableHead className="hidden md:table-cell">Position</TableHead>
                <TableHead className="hidden lg:table-cell">Dila</TableHead>
                <TableHead className="hidden xl:table-cell">Contact</TableHead>
                <TableHead className="hidden lg:table-cell">Unique Code</TableHead>
                <TableHead className="hidden xl:table-cell">Offices</TableHead>
                <TableHead className="w-[60px] text-right sm:w-[80px] sm:text-left">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredOfficers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-32 text-center">
                    <p className="text-sm font-medium text-foreground">
                      No officers match &ldquo;{search}&rdquo;
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Try a name, email, Dila or code.
                    </p>
                  </TableCell>
                </TableRow>
              ) : (
                filteredOfficers.map((officer) => (
                  <TableRow key={officer._id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary">
                          {getOfficerInitials(officer)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium">
                            {getOfficerFullName(officer)}
                          </p>
                          {officer.isAdmin && (
                            <span className="inline-flex items-center gap-1 text-xs text-primary">
                              <Shield className="size-3" /> Admin
                            </span>
                          )}
                          {officer.position && (
                            <p className="text-xs text-muted-foreground md:hidden">
                              {officer.position}
                            </p>
                          )}
                          {(officer.dila || officer.uniqueCode) && (
                            <p className="text-xs text-muted-foreground lg:hidden">
                              {[officer.dila, officer.uniqueCode]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <div className="space-y-0.5">
                        <p className="text-sm font-medium">
                          {officer.position || "—"}
                        </p>
                        {officer.positionType && (
                          <span
                            className={cn(
                              "inline-flex rounded-full px-2 py-0.5 text-xs font-medium",
                              positionBadgeClasses(officer.positionType),
                            )}
                          >
                            {getPositionTypeLabel(officer.positionType)}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <span className="text-sm">{officer.dila || "—"}</span>
                    </TableCell>
                    <TableCell className="hidden xl:table-cell">
                      <div className="space-y-0.5 text-sm">
                        <div className="flex items-center gap-1.5 text-muted-foreground">
                          <Mail className="size-3" />
                          {officer.email}
                        </div>
                        {officer.phoneNumber && (
                          <div className="flex items-center gap-1.5 text-muted-foreground">
                            <Phone className="size-3" />
                            {officer.phoneNumber}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <code className="rounded bg-muted px-1.5 py-0.5 text-xs font-mono">
                        {officer.uniqueCode || "—"}
                      </code>
                    </TableCell>
                    <TableCell className="hidden xl:table-cell">
                      <div className="flex flex-wrap gap-1">
                        {officer.offices?.slice(0, 2).map((officeId) => (
                          <span
                            key={officeId}
                            className="inline-flex rounded bg-muted px-2 py-0.5 text-xs"
                          >
                            {getOfficeName(officeId) || "Office"}
                          </span>
                        ))}
                        {(officer.offices?.length || 0) > 2 && (
                          <span className="inline-flex rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                            +{officer.offices!.length - 2}
                          </span>
                        )}
                        {!officer.offices?.length && (
                          <span className="text-xs text-muted-foreground">
                            None
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right sm:text-left">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="size-10 sm:size-9">
                            <span className="sr-only">Open actions</span>
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuItem
                            onClick={() => handleView(officer._id)}
                          >
                            <Eye className="mr-2 size-4" />
                            View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => handleEdit(officer)}
                          >
                            <Edit className="mr-2 size-4" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => handleDeleteClick(officer)}
                            className="text-destructive"
                          >
                            <Trash2 className="mr-2 size-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        <p className="text-sm text-muted-foreground">
          Showing {filteredOfficers.length} of {officers.length} officers
        </p>
      </div>

      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Delete officer?"
        description={
          <>
            This will permanently delete{" "}
            {officerToDelete && getOfficerFullName(officerToDelete)} from the
            system.
          </>
        }
        confirmLabel="Delete officer"
        loading={deleteMutation.isPending}
        onConfirm={() =>
          officerToDelete && deleteMutation.mutate(officerToDelete)
        }
      />

      <EditOfficerSheet
        officerId={officerToEdit?._id ?? null}
        officerName={officerToEdit ? getOfficerFullName(officerToEdit) : undefined}
        open={editOpen}
        onOpenChange={setEditOpen}
      />
    </>
  );
}
