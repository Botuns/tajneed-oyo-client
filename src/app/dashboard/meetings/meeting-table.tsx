"use client";

import * as React from "react";
import { format } from "date-fns";
import {
  AlertCircle,
  MoreHorizontal,
  Eye,
  Edit,
  Trash2,
  Calendar,
  MapPin,
  Plus,
  Users,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useMeetings } from "@/hooks/meetings/queries/useMeetings";
import { IMeeting } from "@/app/types/meetings";
import { officerService } from "@/app/services/officer";
import { meetingService } from "@/app/services/meetings";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { EmptyState } from "@/components/empty-state";
import { toast } from "@/hooks/use-toast";
import { errorMessage } from "@/lib/form-errors";
import { cn } from "@/lib/utils";
import { EditMeetingSheet } from "./[id]/edit/edit-form";

const STATUS_STYLES: Record<string, string> = {
  scheduled: "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
  SCHEDULED: "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300",
  ongoing: "bg-primary/10 text-primary",
  ONGOING: "bg-primary/10 text-primary",
  completed: "bg-muted text-muted-foreground",
  COMPLETED: "bg-muted text-muted-foreground",
  cancelled: "bg-destructive/10 text-destructive",
  CANCELLED: "bg-destructive/10 text-destructive",
};

function normalizeStatus(status: string): string {
  return status.toLowerCase();
}

export function MeetingTable({
  onCreateMeeting,
}: {
  onCreateMeeting?: () => void;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useMeetings({ page: 1, limit: 10 });
  const meetings = data?.data ?? [];

  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [meetingToDelete, setMeetingToDelete] = React.useState<IMeeting | null>(null);
  // Kept after the sheet closes so its content doesn't blank mid-animation.
  const [meetingToEdit, setMeetingToEdit] = React.useState<IMeeting | null>(null);
  const [editOpen, setEditOpen] = React.useState(false);

  const { data: officers = [] } = useQuery({
    queryKey: ["officers"],
    queryFn: () => officerService.getAll(),
    staleTime: 60000,
  });

  const deleteMutation = useMutation({
    mutationFn: (meeting: IMeeting) => meetingService.delete(meeting.id),
    onSuccess: (_data, meeting) => {
      queryClient.invalidateQueries({ queryKey: ["meetings"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setDeleteDialogOpen(false);
      setMeetingToDelete(null);
      toast({ title: "Meeting deleted", description: `“${meeting.title}” was removed.` });
    },
    onError: (error) => {
      toast({
        title: "Couldn't delete meeting",
        description: errorMessage(error),
        variant: "destructive",
      });
    },
  });

  const getOrganizerName = React.useCallback(
    (id: string) => {
      const officer = officers.find((o) => o._id === id);
      if (officer) {
        const firstName = (officer as { firstName?: string }).firstName;
        const lastName = (officer as { lastName?: string }).lastName;
        if (firstName && lastName) {
          return `${firstName} ${lastName}`;
        }
        return (officer as { name?: string }).name || officer.email || id;
      }
      return id.length > 12 ? `${id.slice(0, 8)}...` : id;
    },
    [officers]
  );

  const getEffectiveStatus = (meeting: IMeeting): string => {
    const now = new Date();
    const meetingDate = new Date(meeting.date);
    const normalizedStatus = normalizeStatus(meeting.status);
    if (
      (normalizedStatus === "scheduled" || normalizedStatus === "ongoing") &&
      meetingDate < now
    ) {
      return "completed";
    }
    return normalizedStatus;
  };

  const formatMeetingTime = (meeting: IMeeting): string => {
    if (meeting.startTime) {
      try {
        const startDate = new Date(meeting.startTime);
        const endDate = meeting.endTime ? new Date(meeting.endTime) : null;
        const startTime = format(startDate, "h:mm a");
        if (endDate) {
          const endTime = format(endDate, "h:mm a");
          return `${startTime} - ${endTime}`;
        }
        return startTime;
      } catch {
        return meeting.time || "N/A";
      }
    }
    return meeting.time || "N/A";
  };

  const handleView = (id: string) => {
    router.push(`/dashboard/meetings/${id}`);
  };

  const handleEdit = (meeting: IMeeting) => {
    setMeetingToEdit(meeting);
    setEditOpen(true);
  };

  const handleDeleteClick = (meeting: IMeeting) => {
    setMeetingToDelete(meeting);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = () => {
    if (meetingToDelete) {
      deleteMutation.mutate(meetingToDelete);
    }
  };

  if (isLoading) {
    return (
      <div className="divide-y divide-border">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="flex items-center gap-4 p-4">
            <div className="size-12 animate-pulse rounded-lg bg-muted" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-48 animate-pulse rounded bg-muted" />
              <div className="h-3 w-32 animate-pulse rounded bg-muted" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (isError && !meetings.length) {
    return (
      <EmptyState
        icon={AlertCircle}
        title="Couldn't load meetings"
        description="Check your connection and try again."
        action={
          <Button variant="outline" onClick={() => refetch()}>
            Retry
          </Button>
        }
      />
    );
  }

  if (!meetings.length) {
    return (
      <EmptyState
        icon={Calendar}
        title="No meetings scheduled"
        description="Create a meeting to start checking officers in."
        action={
          onCreateMeeting && (
            <Button onClick={onCreateMeeting}>
              <Plus />
              Create Meeting
            </Button>
          )
        }
      />
    );
  }

  return (
    <>
      <div className="divide-y divide-border">
        {meetings.map((meeting: IMeeting) => (
          <div
            key={meeting.id}
            className="flex items-start gap-3 p-4 transition-colors duration-150 hover:bg-muted/50 sm:gap-4"
          >
            {/* Date Badge */}
            <div className="flex size-12 shrink-0 flex-col items-center justify-center rounded-lg bg-muted">
              <span className="text-[10px] font-medium uppercase text-muted-foreground">
                {meeting.date ? format(new Date(meeting.date), "MMM") : "N/A"}
              </span>
              <span className="text-lg font-bold leading-none text-foreground">
                {meeting.date ? format(new Date(meeting.date), "dd") : "--"}
              </span>
            </div>

            {/* Meeting Details */}
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h4 className="truncate text-sm font-medium text-foreground">
                    {meeting.title}
                  </h4>
                  {/* On phones, time + status move under the title so the
                      title is not squeezed to nothing. */}
                  <div className="mt-1 flex flex-wrap items-center gap-2 sm:hidden">
                    <span className="text-xs font-medium text-foreground">
                      {formatMeetingTime(meeting)}
                    </span>
                    <span
                      className={cn(
                        "rounded px-2 py-0.5 text-[10px] font-medium capitalize",
                        STATUS_STYLES[getEffectiveStatus(meeting)]
                      )}
                    >
                      {getEffectiveStatus(meeting)}
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <MapPin className="size-3" />
                      {meeting.location || "No location"}
                    </span>
                    <span className="flex items-center gap-1">
                      <Users className="size-3" />
                      {meeting.expectedAttendees?.length || meeting.attendees || 0} attendees
                    </span>
                    <span>Organizer: {getOrganizerName(meeting.organizer)}</span>
                  </div>
                </div>

                {/* Time & Status */}
                <div className="flex shrink-0 items-center gap-3">
                  <div className="hidden text-right sm:block">
                    <p className="text-xs font-medium text-foreground">
                      {formatMeetingTime(meeting)}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "hidden rounded px-2 py-0.5 text-[10px] font-medium capitalize sm:inline",
                      STATUS_STYLES[getEffectiveStatus(meeting)]
                    )}
                  >
                    {getEffectiveStatus(meeting)}
                  </span>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" className="-mr-2 size-10 p-0 sm:mr-0 sm:size-8">
                        <span className="sr-only">Open menu</span>
                        <MoreHorizontal className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Actions</DropdownMenuLabel>
                      <DropdownMenuItem onClick={() => handleView(meeting.id)}>
                        <Eye className="mr-2 size-4" />
                        View Details
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleEdit(meeting)}>
                        <Edit className="mr-2 size-4" />
                        Edit Meeting
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() => handleDeleteClick(meeting)}
                        className="text-destructive"
                      >
                        <Trash2 className="mr-2 size-4" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Delete meeting?"
        description={
          <>
            This action cannot be undone. This will permanently delete the
            meeting &ldquo;{meetingToDelete?.title}&rdquo; and all associated data.
          </>
        }
        confirmLabel="Delete meeting"
        loading={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
      />

      <EditMeetingSheet
        meetingId={meetingToEdit?.id ?? null}
        meetingTitle={meetingToEdit?.title}
        open={editOpen}
        onOpenChange={setEditOpen}
      />
    </>
  );
}