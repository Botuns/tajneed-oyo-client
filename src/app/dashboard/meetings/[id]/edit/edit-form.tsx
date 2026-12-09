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
import { FormSection, FormSkeleton, PICKER_TRIGGER_CLASS } from "@/components/form-section";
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
    title: z.string().min(2, { message: "Title must be at least 2 characters." }),
    description: z.string().min(10, { message: "Description must be at least 10 characters." }),
    date: z.date({ required_error: "A date is required." }),
    startTime: z.string({ required_error: "Start time is required." }),
    endTime: z.string({ required_error: "End time is required." }),
    location: z.string().min(2, { message: "Location must be at least 2 characters." }),
    organizer: z.string({ required_error: "Please select an organizer." }),
    expectedAttendees: z.array(z.string()).min(1, { message: "Please select at least one attendee." }),
    status: z.enum(["scheduled", "ongoing", "completed", "cancelled"], { required_error: "Please select a status." }),
});

type FormValues = z.infer<typeof formSchema>;

const getOfficerName = (officer: IOfficer): string => {
    if (officer.firstName && officer.lastName) return `${officer.firstName} ${officer.lastName}`;
    return officer.email || "Unknown";
};

const getInitials = (officer: IOfficer): string => {
    if (officer.firstName && officer.lastName) return `${officer.firstName.charAt(0)}${officer.lastName.charAt(0)}`;
    return "?";
};

interface EditMeetingFormProps {
    meeting: IMeeting;
    /** Called after a successful save (close the sheet / navigate). */
    onSuccess?: (meeting: IMeeting) => void;
    onCancel?: () => void;
}

export function EditMeetingForm({ meeting, onSuccess, onCancel }: EditMeetingFormProps) {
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

    const filteredOfficers = selectedOffice === "all"
        ? officers
        : officers.filter((officer) => officer.offices?.includes(selectedOffice));

    // Parse meeting data for form defaults
    const meetingDate = meeting.date ? new Date(meeting.date) : new Date();
    const startTimeStr = meeting.startTime ? format(new Date(meeting.startTime), "HH:mm") : "09:00";
    const endTimeStr = meeting.endTime ? format(new Date(meeting.endTime), "HH:mm") : "10:00";

    const form = useForm<FormValues>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            title: meeting.title || "",
            description: meeting.description || "",
            date: meetingDate,
            startTime: startTimeStr,
            endTime: endTimeStr,
            location: meeting.location || "",
            organizer: meeting.organizer || "",
            expectedAttendees: meeting.expectedAttendees || [],
            status: (meeting.status?.toLowerCase() || "scheduled") as "scheduled" | "ongoing" | "completed" | "cancelled",
        },
    });

    const selectedAttendees = useWatch({ control: form.control, name: "expectedAttendees" });

    const handleSelectAll = () => {
        const allFilteredIds = filteredOfficers.map((o) => o._id);
        const currentSelected = new Set(selectedAttendees);
        allFilteredIds.forEach((id) => currentSelected.add(id));
        form.setValue("expectedAttendees", Array.from(currentSelected), { shouldValidate: true });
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

    const allFilteredSelected = filteredOfficers.length > 0 && filteredOfficers.every((o) => selectedAttendees.includes(o._id));

    const updateMutation = useMutation({
        mutationFn: (data: FormValues) => {
            const startTime = new Date(
                data.date.getFullYear(),
                data.date.getMonth(),
                data.date.getDate(),
                Number(data.startTime.split(":")[0]),
                Number(data.startTime.split(":")[1])
            ).toISOString();

            const endTime = new Date(
                data.date.getFullYear(),
                data.date.getMonth(),
                data.date.getDate(),
                Number(data.endTime.split(":")[0]),
                Number(data.endTime.split(":")[1])
            ).toISOString();

            return meetingService.update(meeting.id, {
                title: data.title,
                description: data.description,
                date: data.date.toISOString(),
                startTime,
                endTime,
                location: data.location,
                organizer: data.organizer,
                expectedAttendees: data.expectedAttendees,
                status: data.status,
            });
        },
        onSuccess: (_updated, data) => {
            queryClient.invalidateQueries({ queryKey: ["meetings"] });
            queryClient.invalidateQueries({ queryKey: ["meeting", meeting.id] });
            queryClient.invalidateQueries({ queryKey: ["dashboard"] });
            toast({ title: "Meeting updated", description: `“${data.title}” was saved.` });
        },
        onError: (error) => {
            toast({
                title: "Couldn't save meeting",
                description: errorMessage(error),
                variant: "destructive",
            });
        },
    });

    return (
        <Form {...form}>
            <form
                id={formId}
                onSubmit={form.handleSubmit((data) =>
                    updateMutation.mutate(data, { onSuccess: (updated) => onSuccess?.(updated) })
                )}
                className="space-y-6"
            >
                {/* Meeting Details */}
                <FormSection title="Meeting Details" description="Update basic information" icon={<FileText className="size-4" />}>
                    <div className="space-y-4">
                        <FormField
                            control={form.control}
                            name="title"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Title</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Meeting title" className="bg-muted" {...field} />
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
                                        <Textarea placeholder="Meeting description" className="min-h-[100px] resize-none bg-muted" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>
                </FormSection>

                {/* Date & Time */}
                <FormSection title="Date & Time" description="Schedule details" icon={<Clock className="size-4" />}>
                    {/* In a sheet the date always gets its own row */}
                    <div className={cn("grid gap-4 sm:grid-cols-2", !inSheet && "lg:grid-cols-3")}>
                        <FormField
                            control={form.control}
                            name="date"
                            render={({ field }) => (
                                <FormItem className={cn("flex flex-col sm:col-span-2", !inSheet && "lg:col-span-1")}>
                                    <FormLabel>Date</FormLabel>
                                    <Popover>
                                        <PopoverTrigger asChild>
                                            <FormControl>
                                                <Button variant="ghost" className={cn(PICKER_TRIGGER_CLASS, !field.value && "text-muted-foreground")}>
                                                    {field.value ? format(field.value, "MMM dd, yyyy") : <span>Pick a date</span>}
                                                    <CalendarIcon className="ml-auto size-4 opacity-50" />
                                                </Button>
                                            </FormControl>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-auto p-0" align="start">
                                            <Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus />
                                        </PopoverContent>
                                    </Popover>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField control={form.control} name="startTime" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Start Time</FormLabel>
                                <FormControl><Input type="time" className="bg-muted" {...field} /></FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />
                        <FormField control={form.control} name="endTime" render={({ field }) => (
                            <FormItem>
                                <FormLabel>End Time</FormLabel>
                                <FormControl><Input type="time" className="bg-muted" {...field} /></FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />
                    </div>
                </FormSection>

                {/* Location & Status */}
                <FormSection title="Location & Status" icon={<MapPin className="size-4" />}>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <FormField control={form.control} name="location" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Location</FormLabel>
                                <FormControl>
                                    <div className="relative">
                                        <MapPin className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                                        <Input className="bg-muted pl-9" placeholder="Meeting location" {...field} />
                                    </div>
                                </FormControl>
                                <FormMessage />
                            </FormItem>
                        )} />
                        <FormField control={form.control} name="status" render={({ field }) => (
                            <FormItem>
                                <FormLabel>Status</FormLabel>
                                <Select onValueChange={field.onChange} value={field.value}>
                                    <FormControl>
                                        <SelectTrigger className="bg-muted"><SelectValue placeholder="Select status" /></SelectTrigger>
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
                        )} />
                    </div>
                </FormSection>

                {/* Organizer */}
                <FormSection title="Organizer" icon={<User className="size-4" />}>
                    <FormField control={form.control} name="organizer" render={({ field }) => (
                        <FormItem>
                            <FormLabel>Select Organizer</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value} disabled={loadingOfficers}>
                                <FormControl>
                                    <SelectTrigger className="bg-muted">
                                        <SelectValue placeholder={loadingOfficers ? "Loading..." : "Select organizer"} />
                                    </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    {officers.map((officer) => (
                                        <SelectItem key={officer._id} value={officer._id}>{getOfficerName(officer)}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )} />
                </FormSection>

                {/* Attendees */}
                <FormSection title="Expected Attendees" icon={<Users className="size-4" />}>
                    <FormField control={form.control} name="expectedAttendees" render={({ field }) => (
                        <FormItem>
                            <div className="mb-4 flex flex-wrap items-center gap-3">
                                <div className="flex w-full items-center gap-2 sm:w-auto">
                                    <Building2 className="size-4 shrink-0 text-muted-foreground" />
                                    <Select value={selectedOffice} onValueChange={setSelectedOffice} disabled={loadingOffices}>
                                        <SelectTrigger className="h-10 w-full bg-muted text-sm sm:h-8 sm:w-[180px]">
                                            <SelectValue placeholder="Filter by office" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">All Officers</SelectItem>
                                            {offices.map((office) => (
                                                <SelectItem key={office._id} value={office._id}>{office.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="flex gap-2">
                                    <Button type="button" variant="outline" size="sm" onClick={handleSelectAll} disabled={allFilteredSelected}>
                                        <Check />Select All
                                    </Button>
                                    <Button type="button" variant="outline" size="sm" onClick={handleDeselectAll} disabled={selectedAttendees.length === 0}>
                                        Clear
                                    </Button>
                                </div>
                            </div>
                            <div className="mb-3 flex items-center justify-between">
                                <FormLabel className="text-sm">{filteredOfficers.length} officers</FormLabel>
                                <span className="text-xs font-medium text-primary">{field.value?.length || 0} selected</span>
                            </div>
                            <div className="max-h-64 space-y-1.5 overflow-y-auto rounded-lg border border-border bg-muted p-2">
                                {loadingOfficers ? (
                                    <div className="py-8 text-center text-sm text-muted-foreground">Loading...</div>
                                ) : filteredOfficers.length === 0 ? (
                                    <div className="py-8 text-center text-sm text-muted-foreground">No officers</div>
                                ) : (
                                    filteredOfficers.map((officer) => (
                                        <label key={officer._id} className={cn("flex cursor-pointer items-center gap-3 rounded-lg p-2.5 transition-colors", field.value?.includes(officer._id) ? "bg-primary/10" : "hover:bg-card")}>
                                            <Checkbox checked={field.value?.includes(officer._id)} onCheckedChange={(checked) => {
                                                const vals = new Set(field.value || []);
                                                if (checked) vals.add(officer._id);
                                                else vals.delete(officer._id);
                                                field.onChange(Array.from(vals));
                                            }} />
                                            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary">{getInitials(officer)}</div>
                                            <div className="flex-1 min-w-0">
                                                <p className="text-sm font-medium">{getOfficerName(officer)}</p>
                                                <p className="truncate text-xs text-muted-foreground">{officer.email}</p>
                                            </div>
                                        </label>
                                    ))
                                )}
                            </div>
                            <FormMessage />
                        </FormItem>
                    )} />
                </FormSection>
            </form>

            <ResponsiveSheetActions>
                <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
                <Button type="submit" form={formId} loading={updateMutation.isPending}>
                    Save Changes
                </Button>
            </ResponsiveSheetActions>
        </Form>
    );
}

interface EditMeetingSheetProps {
    meetingId: string | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    /** Shown in the description while the record loads. */
    meetingTitle?: string;
}

/** Edit a meeting in a side sheet (desktop) / bottom drawer (phone). */
export function EditMeetingSheet({ meetingId, open, onOpenChange, meetingTitle }: EditMeetingSheetProps) {
    const { data: meeting, isError } = useQuery({
        queryKey: ["meeting", meetingId],
        queryFn: () => meetingService.getById(meetingId as string),
        enabled: open && !!meetingId,
    });

    const title = meeting?.title ?? meetingTitle;

    return (
        <ResponsiveSheet
            open={open}
            onOpenChange={onOpenChange}
            title="Edit meeting"
            description={title ? <>Update details for &ldquo;{title}&rdquo;</> : undefined}
        >
            {meeting ? (
                <EditMeetingForm
                    key={meeting.id}
                    meeting={meeting}
                    onSuccess={() => onOpenChange(false)}
                    onCancel={() => onOpenChange(false)}
                />
            ) : isError ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                    This meeting could not be loaded. It may have been deleted.
                </p>
            ) : (
                <FormSkeleton sections={5} />
            )}
        </ResponsiveSheet>
    );
}
