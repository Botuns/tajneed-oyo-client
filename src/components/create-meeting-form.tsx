"use client";

import { useId, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CalendarIcon,
  Check,
  Clock,
  MapPin,
  User,
  Users,
  FileText,
  Building2,
} from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import * as z from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  ResponsiveSheet,
  ResponsiveSheetActions,
  useResponsiveSheet,
} from "@/components/ui/responsive-sheet";
import { FormSection, PICKER_TRIGGER_CLASS } from "@/components/form-section";
import { toast } from "@/hooks/use-toast";
import { errorMessage } from "@/lib/form-errors";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { meetingService } from "@/app/services/meetings";
import { officerService } from "@/app/services/officer";
import { officeService } from "@/app/services/office";
import { IMeeting } from "@/app/types/meetings";
import { IOfficer } from "@/app/types/officer";

const formSchema = z.object({
  title: z.string().min(2, {
    message: "Title must be at least 2 characters.",
  }),
  description: z.string().min(10, {
    message: "Description must be at least 10 characters.",
  }),
  date: z.date({
    required_error: "A date is required.",
  }),
  startTime: z.string({
    required_error: "Start time is required.",
  }),
  endTime: z.string({
    required_error: "End time is required.",
  }),
  location: z.string().min(2, {
    message: "Location must be at least 2 characters.",
  }),
  organizer: z.string({
    required_error: "Please select an organizer.",
  }),
  expectedAttendees: z.array(z.string()).min(1, {
    message: "Please select at least one attendee.",
  }),
  status: z.enum(["scheduled", "ongoing", "completed", "cancelled"], {
    required_error: "Please select a status.",
  }),
});

type FormValues = z.infer<typeof formSchema>;

const getOfficerName = (officer: IOfficer): string => {
  if (officer.firstName && officer.lastName) {
    return `${officer.firstName} ${officer.lastName}`;
  }
  return officer.email || "Unknown";
};

const getInitials = (officer: IOfficer): string => {
  if (officer.firstName && officer.lastName) {
    return `${officer.firstName.charAt(0)}${officer.lastName.charAt(0)}`;
  }
  return "?";
};

interface CreateMeetingFormProps {
  /** Called after the meeting is created (close the sheet / navigate). */
  onSuccess?: (meeting: IMeeting) => void;
  onCancel?: () => void;
}

export function CreateMeetingForm({ onSuccess, onCancel }: CreateMeetingFormProps) {
  const formId = useId();
  const inSheet = !!useResponsiveSheet();
  const queryClient = useQueryClient();
  const [selectedOffice, setSelectedOffice] = useState<string>("all");

  const { data: officers = [], isLoading: loadingOfficers } = useQuery({
    queryKey: ["officers"],
    queryFn: () => officerService.getAll(),
    staleTime: 60000,
  });
  const { data: officesData, isLoading: loadingOffices } = useQuery({
    queryKey: ["offices"],
    queryFn: () => officeService.getAll({ page: 1, limit: 100 }),
    staleTime: 60000,
  });
  const offices = officesData?.data ?? [];

  const getOfficeName = (officeId: string): string => {
    const office = offices.find((o) => o._id === officeId);
    return office?.name || "";
  };

  // Filter officers by selected office
  const filteredOfficers =
    selectedOffice === "all"
      ? officers
      : officers.filter((officer) =>
        officer.offices?.includes(selectedOffice)
      );

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      description: "",
      startTime: "09:00",
      endTime: "10:00",
      location: "",
      expectedAttendees: [],
      status: "scheduled",
    },
  });

  const selectedAttendees = useWatch({
    control: form.control,
    name: "expectedAttendees",
  });

  const handleSelectAll = () => {
    const allFilteredIds = filteredOfficers.map((o) => o._id);
    const currentSelected = new Set(selectedAttendees);
    allFilteredIds.forEach((id) => currentSelected.add(id));
    form.setValue("expectedAttendees", Array.from(currentSelected), {
      shouldValidate: true,
    });
  };

  const handleDeselectAll = () => {
    if (selectedOffice === "all") {
      form.setValue("expectedAttendees", []);
    } else {
      const filteredIds = new Set(filteredOfficers.map((o) => o._id));
      const remaining = selectedAttendees.filter((id) => !filteredIds.has(id));
      form.setValue("expectedAttendees", remaining);
    }
  };

  const handleSelectByOffice = (officeId: string) => {
    const officeOfficers = officers.filter((o) => o.offices?.includes(officeId));
    const officeOfficerIds = officeOfficers.map((o) => o._id);
    const currentSelected = new Set(selectedAttendees);
    officeOfficerIds.forEach((id) => currentSelected.add(id));
    form.setValue("expectedAttendees", Array.from(currentSelected), {
      shouldValidate: true,
    });
  };

  const allFilteredSelected =
    filteredOfficers.length > 0 &&
    filteredOfficers.every((o) => selectedAttendees.includes(o._id));

  const createMutation = useMutation({
    mutationFn: (values: FormValues) => {
      const startTime = new Date(
        values.date.getFullYear(),
        values.date.getMonth(),
        values.date.getDate(),
        Number(values.startTime.split(":")[0]),
        Number(values.startTime.split(":")[1])
      ).toISOString();

      const endTime = new Date(
        values.date.getFullYear(),
        values.date.getMonth(),
        values.date.getDate(),
        Number(values.endTime.split(":")[0]),
        Number(values.endTime.split(":")[1])
      ).toISOString();

      return meetingService.create({
        title: values.title,
        description: values.description,
        date: values.date.toISOString(),
        startTime,
        endTime,
        location: values.location,
        organizer: values.organizer,
        expectedAttendees: values.expectedAttendees,
        status: values.status,
      });
    },
    onSuccess: (_meeting, values) => {
      queryClient.invalidateQueries({ queryKey: ["meetings"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast({
        title: "Meeting created",
        description: `“${values.title}” is scheduled for ${format(values.date, "EEE d MMM")}.`,
      });
    },
    onError: (error) => {
      toast({
        title: "Couldn't create meeting",
        description: errorMessage(error),
        variant: "destructive",
      });
    },
  });

  return (
    <Form {...form}>
      <form
        id={formId}
        onSubmit={form.handleSubmit((values) =>
          createMutation.mutate(values, {
            onSuccess: (meeting) => onSuccess?.(meeting),
          })
        )}
        className="space-y-6"
      >
        {/* Meeting Details Section */}
        <FormSection
          title="Meeting Details"
          description="Basic information about the meeting"
          icon={<FileText className="size-4" />}
        >
          <div className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Monthly Department Meeting"
                      className="bg-muted"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Monthly meeting to discuss department progress..."
                      className="min-h-[100px] resize-none bg-muted"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </FormSection>

        {/* Date & Time Section */}
        <FormSection
          title="Date & Time"
          description="When will this meeting take place"
          icon={<Clock className="size-4" />}
        >
          {/* Date gets its own row until there is room for all three fields
              (always, inside a sheet) */}
          <div className={cn("grid gap-4 sm:grid-cols-2", !inSheet && "lg:grid-cols-3")}>
            <FormField
              control={form.control}
              name="date"
              render={({ field }) => (
                <FormItem
                  className={cn(
                    "flex flex-col sm:col-span-2",
                    !inSheet && "lg:col-span-1"
                  )}
                >
                  <FormLabel>Date</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant="ghost"
                          className={cn(
                            PICKER_TRIGGER_CLASS,
                            !field.value && "text-muted-foreground"
                          )}
                        >
                          {field.value ? (
                            format(field.value, "MMM dd, yyyy")
                          ) : (
                            <span>Pick a date</span>
                          )}
                          <CalendarIcon className="ml-auto size-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={field.onChange}
                        disabled={(date) =>
                          date < new Date() || date < new Date("1900-01-01")
                        }
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="startTime"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Start Time</FormLabel>
                  <FormControl>
                    <Input type="time" className="bg-muted" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="endTime"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>End Time</FormLabel>
                  <FormControl>
                    <Input type="time" className="bg-muted" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </FormSection>

        {/* Location & Status Section */}
        <FormSection
          title="Location & Status"
          description="Where and current status"
          icon={<MapPin className="size-4" />}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="location"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Location</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <MapPin className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        className="bg-muted pl-9"
                        placeholder="Meeting Room 1"
                        {...field}
                      />
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Status</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger className="bg-muted">
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="scheduled">Scheduled</SelectItem>
                      <SelectItem value="ongoing">Ongoing</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                      <SelectItem value="cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </FormSection>

        {/* Organizer Section */}
        <FormSection
          title="Organizer"
          description="Who is responsible for this meeting"
          icon={<User className="size-4" />}
        >
          <FormField
            control={form.control}
            name="organizer"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Select Organizer</FormLabel>
                <Select
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                  disabled={loadingOfficers}
                >
                  <FormControl>
                    <SelectTrigger className="bg-muted">
                      <SelectValue
                        placeholder={
                          loadingOfficers ? "Loading..." : "Select organizer"
                        }
                      />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {officers.map((officer) => (
                      <SelectItem key={officer._id} value={officer._id}>
                        {getOfficerName(officer)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormDescription>
                  The officer responsible for organizing this meeting
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </FormSection>

        {/* Attendees Section */}
        <FormSection
          title="Expected Attendees"
          description="Select officers expected to attend"
          icon={<Users className="size-4" />}
        >
          <FormField
            control={form.control}
            name="expectedAttendees"
            render={({ field }) => (
              <FormItem>
                {/* Filter and Actions Row */}
                <div className="mb-4 flex flex-wrap items-center gap-3">
                  {/* Filter by Office */}
                  <div className="flex w-full items-center gap-2 sm:w-auto">
                    <Building2 className="size-4 shrink-0 text-muted-foreground" />
                    <Select
                      value={selectedOffice}
                      onValueChange={setSelectedOffice}
                      disabled={loadingOffices}
                    >
                      <SelectTrigger className="h-10 w-full bg-muted text-sm sm:h-8 sm:w-[180px]">
                        <SelectValue placeholder="Filter by office" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Officers</SelectItem>
                        {offices.map((office) => (
                          <SelectItem key={office._id} value={office._id}>
                            {office.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Quick Select Buttons */}
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleSelectAll}
                      disabled={allFilteredSelected}
                    >
                      <Check />
                      Select All
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleDeselectAll}
                      disabled={selectedAttendees.length === 0}
                    >
                      Clear
                    </Button>
                  </div>

                  {/* Quick Office Selects */}
                  {offices.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {offices.slice(0, 4).map((office) => (
                        <button
                          key={office._id}
                          type="button"
                          onClick={() => handleSelectByOffice(office._id)}
                          className="rounded-full border border-border bg-muted px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary sm:px-2.5 sm:py-1 sm:text-[11px]"
                        >
                          + {office.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Selection Count */}
                <div className="mb-3 flex items-center justify-between">
                  <FormLabel className="text-sm">
                    {selectedOffice !== "all" && (
                      <span className="text-primary">
                        {getOfficeName(selectedOffice)} •{" "}
                      </span>
                    )}
                    {filteredOfficers.length} officer
                    {filteredOfficers.length !== 1 ? "s" : ""}
                  </FormLabel>
                  <span className="text-xs font-medium text-primary">
                    {field.value?.length || 0} selected
                  </span>
                </div>

                {/* Officer List */}
                <div className="max-h-64 space-y-1.5 overflow-y-auto rounded-lg border border-border bg-muted p-2">
                  {loadingOfficers ? (
                    <div className="py-8 text-center text-sm text-muted-foreground">
                      Loading officers...
                    </div>
                  ) : filteredOfficers.length === 0 ? (
                    <div className="py-8 text-center text-sm text-muted-foreground">
                      {selectedOffice !== "all"
                        ? "No officers in this office"
                        : "No officers available"}
                    </div>
                  ) : (
                    filteredOfficers.map((officer) => (
                      <label
                        key={officer._id}
                        className={cn(
                          "flex cursor-pointer items-center gap-3 rounded-lg p-2.5 transition-colors duration-150",
                          field.value?.includes(officer._id)
                            ? "bg-primary/10"
                            : "hover:bg-card"
                        )}
                      >
                        <Checkbox
                          checked={field.value?.includes(officer._id)}
                          onCheckedChange={(checked) => {
                            const currentValues = new Set(field.value || []);
                            if (checked) {
                              currentValues.add(officer._id);
                            } else {
                              currentValues.delete(officer._id);
                            }
                            field.onChange(Array.from(currentValues));
                          }}
                        />
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary">
                          {getInitials(officer)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground">
                            {getOfficerName(officer)}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {officer.email}
                            {officer.offices && officer.offices.length > 0 && (
                              <span className="ml-1">
                                • {officer.offices.map(getOfficeName).filter(Boolean).join(", ")}
                              </span>
                            )}
                          </p>
                        </div>
                      </label>
                    ))
                  )}
                </div>
                <FormMessage />
              </FormItem>
            )}
          />
        </FormSection>
      </form>

      {/* Form Actions */}
      <ResponsiveSheetActions>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" form={formId} loading={createMutation.isPending}>
          Create Meeting
        </Button>
      </ResponsiveSheetActions>
    </Form>
  );
}

/** Schedule a meeting in a side sheet (desktop) / bottom drawer (phone). */
export function CreateMeetingSheet({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <ResponsiveSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Create meeting"
      description="Schedule a new meeting for officers to check in"
    >
      <CreateMeetingForm
        onSuccess={() => onOpenChange(false)}
        onCancel={() => onOpenChange(false)}
      />
    </ResponsiveSheet>
  );
}
