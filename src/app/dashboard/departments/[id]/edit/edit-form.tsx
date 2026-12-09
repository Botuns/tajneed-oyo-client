"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import * as z from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  User,
  Mail,
  Phone,
  Calendar,
  Building2,
  Shield,
  CalendarIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Calendar as CalendarPicker } from "@/components/ui/calendar";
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
import {
  ResponsiveSheet,
  ResponsiveSheetActions,
} from "@/components/ui/responsive-sheet";
import {
  FormSection,
  FormSkeleton,
  PICKER_TRIGGER_CLASS,
} from "@/components/form-section";
import { toast } from "@/hooks/use-toast";
import { errorMessage, setServerFieldError } from "@/lib/form-errors";
import { officerService } from "@/app/services/officer";
import { officeService } from "@/app/services/office";
import {
  IOfficer,
  IUpdateOfficerDto,
  UserType,
  PositionType,
} from "@/app/types/officer";
import { cn } from "@/lib/utils";

const formSchema = z.object({
  firstName: z.string().min(2, { message: "First name is required." }),
  lastName: z.string().min(2, { message: "Last name is required." }),
  email: z.string().email({ message: "Valid email is required." }),
  phoneNumber: z
    .string()
    .min(10, { message: "Valid phone number is required." }),
  position: z.string().min(2, { message: "Position title is required." }),
  positionType: z.nativeEnum(PositionType, {
    required_error: "Position type is required.",
  }),
  dila: z.string().min(2, { message: "Dila (local jamaat) is required." }),
  userType: z.nativeEnum(UserType),
  isAdmin: z.boolean(),
  offices: z.array(z.string()),
  tenureStart: z.date({ required_error: "Tenure start is required." }),
  tenureEnd: z.date().optional(),
});

type FormValues = z.infer<typeof formSchema>;

// API conflicts (e.g. "This email is already used by ...") are also shown
// under the field they are about.
const SERVER_FIELD_HINTS: [RegExp, keyof FormValues][] = [
  [/e-?mail/i, "email"],
  [/phone/i, "phoneNumber"],
];

interface EditOfficerFormProps {
  officer: IOfficer;
  /** Called after a successful save (close the sheet / navigate). */
  onSuccess?: (officer: IOfficer) => void;
  onCancel?: () => void;
}

export function EditOfficerForm({
  officer,
  onSuccess,
  onCancel,
}: EditOfficerFormProps) {
  const formId = React.useId();
  const queryClient = useQueryClient();

  const { data: officesData } = useQuery({
    queryKey: ["offices"],
    queryFn: () => officeService.getAll({ page: 1, limit: 100 }),
    staleTime: 60000,
  });
  const offices = officesData?.data ?? [];

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      firstName: officer.firstName || "",
      lastName: officer.lastName || "",
      email: officer.email || "",
      phoneNumber: officer.phoneNumber || "",
      position: officer.position || "",
      positionType: officer.positionType || PositionType.HEAD,
      dila: officer.dila || "",
      userType: officer.userType || UserType.OFFICER,
      isAdmin: officer.isAdmin || false,
      offices: officer.offices || [],
      tenureStart: officer.tenureStart
        ? new Date(officer.tenureStart)
        : new Date(),
      tenureEnd: officer.tenureEnd ? new Date(officer.tenureEnd) : undefined,
    },
  });

  const updateMutation = useMutation({
    mutationFn: (data: FormValues) => {
      const dto: IUpdateOfficerDto = {
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phoneNumber: data.phoneNumber,
        position: data.position,
        positionType: data.positionType,
        dila: data.dila,
        userType: data.userType,
        isAdmin: data.isAdmin,
        offices: data.offices,
        tenureStart: data.tenureStart.toISOString(),
        tenureEnd: data.tenureEnd?.toISOString(),
      };
      return officerService.update(officer._id, dto);
    },
    onSuccess: (_updated, data) => {
      queryClient.invalidateQueries({ queryKey: ["officers"] });
      queryClient.invalidateQueries({ queryKey: ["officer", officer._id] });
      // Office assignments change office headcounts.
      queryClient.invalidateQueries({ queryKey: ["offices"] });
      queryClient.invalidateQueries({ queryKey: ["office"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast({
        title: "Officer updated",
        description: `${data.firstName} ${data.lastName}'s details were saved.`,
      });
    },
    onError: (error) => {
      const message = errorMessage(error);
      setServerFieldError(form, message, SERVER_FIELD_HINTS);
      toast({
        title: "Couldn't save officer",
        description: message,
        variant: "destructive",
      });
    },
  });

  const selectedOffices = useWatch({ control: form.control, name: "offices" });

  return (
    <Form {...form}>
      <form
        id={formId}
        onSubmit={form.handleSubmit((data) =>
          updateMutation.mutate(data, {
            onSuccess: (updated) => onSuccess?.(updated),
          }),
        )}
        className="space-y-6"
      >
        <FormSection
          title="Personal Information"
          icon={<User className="size-4" />}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="firstName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>First Name</FormLabel>
                  <FormControl>
                    <Input placeholder="John" className="bg-muted" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="lastName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Last Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Doe" className="bg-muted" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </FormSection>

        <FormSection title="Contact Details" icon={<Mail className="size-4" />}>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        type="email"
                        className="bg-muted pl-9"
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
              name="phoneNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Phone Number</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                      <Input type="tel" className="bg-muted pl-9" {...field} />
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </FormSection>

        <FormSection
          title="Position & Dila"
          icon={<Shield className="size-4" />}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="position"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Position Title</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., Nazim Tabligh"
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
              name="positionType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Position Type</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="bg-muted">
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value={PositionType.EXECUTIVE}>
                        Executive (State Qaid, Mut&apos;amad)
                      </SelectItem>
                      <SelectItem value={PositionType.HEAD}>
                        Head (Nazim)
                      </SelectItem>
                      <SelectItem value={PositionType.ASSISTANT}>
                        Assistant (Naib)
                      </SelectItem>
                      <SelectItem value={PositionType.SPECIAL}>
                        Special (Muhasib, Murabiy)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <div className="mt-4">
            <FormField
              control={form.control}
              name="dila"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Dila (Local Jamaat)</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., Ibadan, Monatan"
                      className="bg-muted"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </FormSection>

        <FormSection
          title="Role & Permissions"
          icon={<Shield className="size-4" />}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="userType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>User Type</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger className="bg-muted">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value={UserType.ADMIN}>Admin</SelectItem>
                      <SelectItem value={UserType.OFFICER}>Officer</SelectItem>
                      <SelectItem value={UserType.GUEST}>Guest</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="isAdmin"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-lg border border-border p-4">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>Administrator</FormLabel>
                    <FormDescription>Grant admin privileges</FormDescription>
                  </div>
                </FormItem>
              )}
            />
          </div>
        </FormSection>

        <FormSection
          title="Tenure Period"
          icon={<Calendar className="size-4" />}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="tenureStart"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Start Date</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant="ghost"
                          className={cn(
                            PICKER_TRIGGER_CLASS,
                            !field.value && "text-muted-foreground",
                          )}
                        >
                          {field.value
                            ? format(field.value, "PPP")
                            : "Pick date"}
                          <CalendarIcon className="ml-auto size-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <CalendarPicker
                        mode="single"
                        selected={field.value}
                        onSelect={field.onChange}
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
              name="tenureEnd"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>End Date (Optional)</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant="ghost"
                          className={cn(
                            PICKER_TRIGGER_CLASS,
                            !field.value && "text-muted-foreground",
                          )}
                        >
                          {field.value ? format(field.value, "PPP") : "Ongoing"}
                          <CalendarIcon className="ml-auto size-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <CalendarPicker
                        mode="single"
                        selected={field.value}
                        onSelect={field.onChange}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </FormSection>

        <FormSection
          title="Office Assignments"
          icon={<Building2 className="size-4" />}
        >
          <FormField
            control={form.control}
            name="offices"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{selectedOffices.length} offices selected</FormLabel>
                <div className="max-h-48 space-y-2 overflow-y-auto rounded-lg border border-border bg-muted p-2">
                  {offices.length === 0 ? (
                    <p className="p-4 text-center text-sm text-muted-foreground">
                      No offices available
                    </p>
                  ) : (
                    offices.map((office) => (
                      <label
                        key={office._id}
                        className={cn(
                          "flex cursor-pointer items-center gap-3 rounded-lg p-2.5 transition-colors",
                          field.value?.includes(office._id)
                            ? "bg-primary/10"
                            : "hover:bg-card",
                        )}
                      >
                        <Checkbox
                          checked={field.value?.includes(office._id)}
                          onCheckedChange={(checked) => {
                            const vals = new Set(field.value || []);
                            if (checked) vals.add(office._id);
                            else vals.delete(office._id);
                            field.onChange(Array.from(vals));
                          }}
                        />
                        <span className="text-sm font-medium">
                          {office.name}
                        </span>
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

      <ResponsiveSheetActions>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          type="submit"
          form={formId}
          loading={updateMutation.isPending}
        >
          Save Changes
        </Button>
      </ResponsiveSheetActions>
    </Form>
  );
}

interface EditOfficerSheetProps {
  officerId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Shown in the description while the record loads. */
  officerName?: string;
}

/** Edit an officer in a side sheet (desktop) / bottom drawer (phone). */
export function EditOfficerSheet({
  officerId,
  open,
  onOpenChange,
  officerName,
}: EditOfficerSheetProps) {
  const { data: officer, isError } = useQuery({
    queryKey: ["officer", officerId],
    queryFn: () => officerService.getById(officerId as string),
    enabled: open && !!officerId,
  });

  const name = officer
    ? `${officer.firstName} ${officer.lastName}`
    : officerName;

  return (
    <ResponsiveSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Edit officer"
      description={name ? `Update details for ${name}` : undefined}
    >
      {officer ? (
        <EditOfficerForm
          key={officer._id}
          officer={officer}
          onSuccess={() => onOpenChange(false)}
          onCancel={() => onOpenChange(false)}
        />
      ) : isError ? (
        <p className="py-8 text-center text-sm text-muted-foreground">
          This officer could not be loaded. They may have been deleted.
        </p>
      ) : (
        <FormSkeleton sections={4} />
      )}
    </ResponsiveSheet>
  );
}
