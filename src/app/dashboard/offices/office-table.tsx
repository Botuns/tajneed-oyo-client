"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ChevronDown,
  MoreHorizontal,
  Search,
  SlidersHorizontal,
  Eye,
  Edit,
  Trash2,
  Building2,
  Plus,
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
import { OfficeFilters, IOffice } from "@/app/types/office";
import { useOffices } from "@/hooks/office/queries/useOffices";
import { officeService } from "@/app/services/office";
import { EditOfficeSheet } from "./[id]/edit/edit-form";

export function OfficeTable({ onCreateOffice }: { onCreateOffice?: () => void }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [filters, setFilters] = React.useState<OfficeFilters>({
    page: 1,
    limit: 10,
  });
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [officeToDelete, setOfficeToDelete] = React.useState<IOffice | null>(null);
  // Kept after the sheet closes so its content doesn't blank mid-animation.
  const [officeToEdit, setOfficeToEdit] = React.useState<IOffice | null>(null);
  const [editOpen, setEditOpen] = React.useState(false);

  const { data, isLoading, isFetching, isError, refetch } = useOffices(filters);
  const offices = data?.data ?? [];
  const totalOffices = offices.length;
  const totalPages = Math.ceil(totalOffices / filters.limit);

  const deleteMutation = useMutation({
    mutationFn: (office: IOffice) => officeService.delete(office._id),
    onSuccess: (_data, office) => {
      queryClient.invalidateQueries({ queryKey: ["offices"] });
      setDeleteDialogOpen(false);
      setOfficeToDelete(null);
      toast({ title: `${office.name} deleted` });
    },
    onError: (error) => {
      toast({
        title: "Couldn't delete office",
        description: errorMessage(error),
        variant: "destructive",
      });
    },
  });

  const handleSearch = (search: string) => {
    setFilters((prev) => ({ ...prev, search, page: 1 }));
  };

  const handleSort = (sortBy: OfficeFilters["sortBy"]) => {
    setFilters((prev) => ({
      ...prev,
      sortBy,
      sortOrder: prev.sortOrder === "asc" ? "desc" : "asc",
      page: 1,
    }));
  };

  const handleView = (id: string) => {
    router.push(`/dashboard/offices/${id}`);
  };

  const handleEdit = (office: IOffice) => {
    setOfficeToEdit(office);
    setEditOpen(true);
  };

  const handleDeleteClick = (office: IOffice) => {
    setOfficeToDelete(office);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = () => {
    if (officeToDelete) {
      deleteMutation.mutate(officeToDelete);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center space-x-4">
            <Skeleton className="h-12 w-[200px]" />
            <Skeleton className="h-12 w-[200px]" />
            <Skeleton className="h-12 w-[300px]" />
          </div>
        ))}
      </div>
    );
  }

  if (isError && offices.length === 0) {
    return (
      <EmptyState
        icon={AlertCircle}
        title="Couldn't load offices"
        description="Check your connection and try again."
        action={
          <Button variant="outline" onClick={() => refetch()}>
            Retry
          </Button>
        }
      />
    );
  }

  // No offices at all (not just none matching a search)
  if (offices.length === 0 && !filters.search) {
    return (
      <EmptyState
        icon={Building2}
        title="No offices yet"
        description="Create the Amila offices so officers can be assigned to them."
        action={
          onCreateOffice && (
            <Button onClick={onCreateOffice}>
              <Plus />
              Create Office
            </Button>
          )
        }
      />
    );
  }

  return (
    <>
      <div className="space-y-4">
        <div className="flex items-center gap-2 sm:gap-4">
          <div className="relative min-w-0 flex-1">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search offices..."
              className="pl-8"
              onChange={(e) => handleSearch(e.target.value)}
            />
          </div>
          <Button variant="outline" size="icon" className="shrink-0">
            <SlidersHorizontal className="h-4 w-4" />
          </Button>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="sm:w-[200px]">
                  <Button
                    variant="ghost"
                    className="-ml-2 flex items-center gap-1 px-2 sm:ml-0 sm:px-4"
                    onClick={() => handleSort("name")}
                  >
                    Name
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead className="hidden lg:table-cell">Email</TableHead>
                <TableHead className="hidden xl:table-cell">Description</TableHead>
                <TableHead className="w-[50px]">
                  <Button
                    variant="ghost"
                    className="flex items-center gap-1 px-2 sm:px-4"
                    onClick={() => handleSort("totalOfficers")}
                  >
                    Officers
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead className="hidden xl:table-cell">Responsibilities</TableHead>
                <TableHead className="w-[60px] text-right sm:w-[100px] sm:text-left">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {offices.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center">
                    <p className="text-sm font-medium text-foreground">
                      No offices match &ldquo;{filters.search}&rdquo;
                    </p>
                  </TableCell>
                </TableRow>
              )}
              {offices.map((office) => (
                <TableRow key={office._id}>
                  {/* overflow-wrap:anywhere lowers the column's min width so long
                      names wrap instead of pushing Actions off-screen on phones */}
                  <TableCell className="font-medium [overflow-wrap:anywhere]">
                    {office.name}
                    {/* Email column is hidden below lg; show it under the name instead */}
                    {office.email && (
                      <span className="block break-all text-xs font-normal text-muted-foreground lg:hidden">
                        {office.email}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">{office.email}</TableCell>
                  <TableCell className="hidden max-w-[300px] truncate xl:table-cell">
                    {office.description}
                  </TableCell>
                  <TableCell>{office.totalOfficers}</TableCell>
                  <TableCell className="hidden xl:table-cell">
                    <div className="flex flex-wrap gap-1">
                      {office.responsibilities.slice(0, 2).map((resp, i) => (
                        <span
                          key={i}
                          className="inline-flex w-fit items-center rounded bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary"
                        >
                          {resp}
                        </span>
                      ))}
                      {office.responsibilities.length > 2 && (
                        <span className="inline-flex items-center rounded bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                          +{office.responsibilities.length - 2}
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
                        <DropdownMenuItem onClick={() => handleView(office._id)}>
                          <Eye className="mr-2 size-4" />
                          View Details
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleEdit(office)}>
                          <Edit className="mr-2 size-4" />
                          Edit Office
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => handleDeleteClick(office)}
                          className="text-destructive"
                        >
                          <Trash2 className="mr-2 size-4" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">
            {isFetching ? (
              <Skeleton className="h-4 w-[200px]" />
            ) : (
              `Showing ${offices.length} of ${totalOffices} offices`
            )}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                setFilters((prev) => ({ ...prev, page: prev.page - 1 }))
              }
              disabled={filters.page === 1 || isFetching}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                setFilters((prev) => ({ ...prev, page: prev.page + 1 }))
              }
              disabled={filters.page === totalPages || isFetching}
            >
              Next
            </Button>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Delete office?"
        description={
          <>
            This action cannot be undone. This will permanently delete the
            office &ldquo;{officeToDelete?.name}&rdquo; and remove all officer assignments.
          </>
        }
        confirmLabel="Delete office"
        loading={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
      />

      <EditOfficeSheet
        officeId={officeToEdit?._id ?? null}
        officeName={officeToEdit?.name}
        open={editOpen}
        onOpenChange={setEditOpen}
      />
    </>
  );
}
