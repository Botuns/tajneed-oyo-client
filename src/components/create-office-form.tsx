"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useForm } from "react-hook-form";
import * as z from "zod";
import { Building2, FileText, ListChecks, Mail, Plus, X } from "lucide-react";

import { Button } from "@/components/ui/button";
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
import { Textarea } from "@/components/ui/textarea";
import {
  ResponsiveSheet,
  ResponsiveSheetActions,
} from "@/components/ui/responsive-sheet";
import { FormSection } from "@/components/form-section";
import { errorMessage, setServerFieldError } from "@/lib/form-errors";
import { useCreateOffice } from "@/hooks/office/mutations/useCreateOffice";
import { IOffice } from "@/app/types/office";

const formSchema = z.object({
  name: z.string().min(2, {
    message: "Office name must be at least 2 characters.",
  }),
  email: z.string().email({
    message: "Please enter a valid email address.",
  }),
  description: z.string().min(10, {
    message: "Description must be at least 10 characters.",
  }),
  responsibilities: z
    .array(
      z.object({
        value: z
          .string()
          .min(1, { message: "Responsibility cannot be empty." }),
      })
    )
    .min(1, {
      message: "Please add at least one responsibility.",
    }),
});

type FormValues = z.infer<typeof formSchema>;

const SERVER_FIELD_HINTS: [RegExp, "name" | "email"][] = [
  [/e-?mail/i, "email"],
  [/name/i, "name"],
];

interface CreateOfficeFormProps {
  /** Called after the office is created (close the sheet / navigate). */
  onSuccess?: (office: IOffice) => void;
  onCancel?: () => void;
}

export function CreateOfficeForm({ onSuccess, onCancel }: CreateOfficeFormProps) {
  const formId = React.useId();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      description: "",
      responsibilities: [{ value: "" }],
    },
    mode: "onChange",
  });

  const { fields, append, remove } = useFieldArray({
    name: "responsibilities",
    control: form.control,
  });
  // Success / error snackbars come from the hook.
  const createOfficeMutation = useCreateOffice();

  function onSubmit(data: FormValues) {
    createOfficeMutation.mutate(
      {
        ...data,
        responsibilities: data.responsibilities.map((r) => r.value),
      },
      {
        onSuccess: (office) => onSuccess?.(office),
        onError: (error) =>
          setServerFieldError(form, errorMessage(error), SERVER_FIELD_HINTS),
      }
    );
  }

  return (
    <Form {...form}>
      <form
        id={formId}
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-6"
      >
        <FormSection
          title="Basic Information"
          icon={<Building2 className="size-4" />}
        >
          <div className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Office Name</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Enter office name"
                      className="bg-muted"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    The official name of the office or department.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Office Email</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        type="email"
                        placeholder="office@example.com"
                        className="bg-muted pl-9"
                        {...field}
                      />
                    </div>
                  </FormControl>
                  <FormDescription>
                    The official email address for this office.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </FormSection>

        <FormSection title="Description" icon={<FileText className="size-4" />}>
          <FormField
            control={form.control}
            name="description"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Office Description</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Enter a brief description of the office's purpose and function"
                    className="min-h-[100px] resize-none bg-muted"
                    {...field}
                  />
                </FormControl>
                <FormDescription>
                  Provide a concise overview of the office&apos;s role and
                  objectives.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </FormSection>

        <FormSection
          title="Responsibilities"
          icon={<ListChecks className="size-4" />}
        >
          <div className="space-y-3">
            {fields.map((field, index) => (
              <FormField
                control={form.control}
                key={field.id}
                name={`responsibilities.${index}.value`}
                render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <div className="flex items-center gap-2">
                        <Input
                          placeholder="Enter responsibility"
                          className="bg-muted"
                          {...field}
                        />
                        {fields.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => remove(index)}
                            className="shrink-0 text-muted-foreground hover:text-destructive"
                            aria-label="Remove responsibility"
                          >
                            <X />
                          </Button>
                        )}
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ))}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => append({ value: "" })}
              className="w-full"
            >
              <Plus />
              Add Responsibility
            </Button>
          </div>
          {form.formState.errors.responsibilities?.root && (
            <p className="mt-2 text-sm text-destructive">
              {form.formState.errors.responsibilities.root.message}
            </p>
          )}
        </FormSection>
      </form>

      <ResponsiveSheetActions>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          type="submit"
          form={formId}
          loading={createOfficeMutation.isPending}
        >
          Create Office
        </Button>
      </ResponsiveSheetActions>
    </Form>
  );
}

/** Create an office in a side sheet (desktop) / bottom drawer (phone). */
export function CreateOfficeSheet({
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
      title="Create office"
      description="Set up a new office or department in OYO ILAQA (Amila)"
    >
      <CreateOfficeForm
        onSuccess={() => onOpenChange(false)}
        onCancel={() => onOpenChange(false)}
      />
    </ResponsiveSheet>
  );
}
