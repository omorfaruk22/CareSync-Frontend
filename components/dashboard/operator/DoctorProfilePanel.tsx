"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus, ShieldCheck, Trash2, UserCheck } from "lucide-react";
import { useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { toast } from "sonner";

import { ErrorState } from "@/components/shared/ErrorState";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ApiError } from "@/lib/api-client";
import {
  doctorProfileSchema,
  qualificationsToLines,
  type DoctorProfileFormValues,
} from "@/schemas/doctor-profile.schema";
import { getDepartments } from "@/services/departments.service";
import {
  submitDoctorApplication,
  updateDoctorProfile,
} from "@/services/doctors.service";

type Mode = "apply" | "update";

/**
 * Operator "My Doctor Profile" — the application the admin verifies.
 * Backend gap worked around here: there is no GET for the operator's own
 * (possibly unverified) profile, so the panel starts in apply mode and
 * switches to update mode when the backend reports an existing profile.
 */
export function DoctorProfilePanel() {
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<Mode>("apply");

  const departmentsQuery = useQuery({
    queryKey: ["departments"],
    queryFn: () => getDepartments(),
    staleTime: 5 * 60 * 1000,
  });

  const form = useForm<DoctorProfileFormValues>({
    resolver: zodResolver(doctorProfileSchema),
    defaultValues: {
      professionalName: "",
      department: "",
      qualifications: "",
      registrationNumber: "",
      licenseDocuments: [{ url: "" }],
      location: "",
      consultationFee: 800,
      biography: "",
      experience: undefined,
    },
    mode: "onBlur",
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "licenseDocuments",
  });

  const {
    formState: { isSubmitting },
  } = form;

  async function onSubmit(values: DoctorProfileFormValues) {
    const payload = {
      professionalName: values.professionalName,
      department: values.department,
      qualifications: qualificationsToLines(values.qualifications),
      registrationNumber: values.registrationNumber,
      licenseDocuments: values.licenseDocuments
        .map((doc) => doc.url.trim())
        .filter(Boolean),
      location: values.location,
      consultationFee: values.consultationFee,
      ...(values.biography ? { biography: values.biography } : {}),
      ...(values.experience !== undefined && !Number.isNaN(values.experience)
        ? { experience: values.experience }
        : {}),
    };

    try {
      if (mode === "apply") {
        await submitDoctorApplication(payload);
        toast.success(
          "Application submitted — an admin will verify your profile. Verified profiles unlock schedule & slots.",
        );
      } else {
        await updateDoctorProfile(payload);
        toast.success(
          "Profile updated. Verification has been reset for renewed admin review.",
        );
      }
      await queryClient.invalidateQueries({ queryKey: ["doctors"] });
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
    } catch (error) {
      if (error instanceof ApiError && error.status === 409 && mode === "apply") {
        setMode("update");
        toast.info(
          "You already have a doctor profile — switched to update mode. Save your changes to resubmit it for review.",
        );
        return;
      }
      toast.error(error instanceof Error ? error.message : "Could not save the profile.");
    }
  }

  if (departmentsQuery.isLoading) {
    return (
      <div className="space-y-3">
        <div className="h-24 w-full rounded-xl border bg-card" />
        <div className="h-96 w-full rounded-xl border bg-card" />
      </div>
    );
  }

  if (departmentsQuery.isError) {
    return (
      <ErrorState
        message={
          departmentsQuery.error instanceof Error
            ? departmentsQuery.error.message
            : "Departments could not be loaded."
        }
        onRetry={() => void departmentsQuery.refetch()}
        retrying={departmentsQuery.isFetching}
      />
    );
  }

  const departments = departmentsQuery.data?.data ?? [];

  return (
    <div className="space-y-5">
      <PageHeader
        title="My Doctor Profile"
        description="Your application is reviewed by an admin. Once verified, you can publish schedule slots and receive patients."
      />

      {/* How verification works */}
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          {
            step: "1. Apply",
            text: "Submit professional details, qualifications and licence links.",
          },
          {
            step: "2. Admin verification",
            text: "An admin approves or rejects the application from the verification queue.",
          },
          {
            step: "3. Publish slots",
            text: "Verified profiles can create schedule slots and see patients.",
          },
        ].map((item) => (
          <div
            key={item.step}
            className="rounded-xl border bg-card p-4 text-sm"
          >
            <p className="font-semibold text-primary">{item.step}</p>
            <p className="mt-1 text-muted-foreground">{item.text}</p>
          </div>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <UserCheck className="h-4 w-4 text-primary" />
            {mode === "apply" ? "Apply as a specialist" : "Update my profile"}
          </CardTitle>
          <CardDescription>
            {mode === "apply"
              ? "All fields match the backend's doctor application contract."
              : "Saving sends your updated profile back into the review queue (verification resets to pending)."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="space-y-4"
              noValidate
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="professionalName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Professional name</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g. Dr. Ayesha Rahman"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="department"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Department</FormLabel>
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                      >
                        <FormControl>
                          <SelectTrigger
                            id="doctor-department"
                            className="w-full"
                          >
                            <SelectValue placeholder="Choose a department" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {departments.map((department) => (
                            <SelectItem
                              key={department.id}
                              value={department.id}
                            >
                              {department.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="registrationNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Registration number</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. BMDC-12345" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="location"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>City / area</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Dhaka" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  control={form.control}
                  name="consultationFee"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Consultation fee (৳)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          step={50}
                          {...field}
                          onChange={(event) =>
                            field.onChange(
                              event.target.value === ""
                                ? Number.NaN
                                : Number(event.target.value),
                            )
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="experience"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Years of experience (optional)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          placeholder="e.g. 8"
                          {...field}
                          value={field.value ?? ""}
                          onChange={(event) =>
                            field.onChange(
                              event.target.value === ""
                                ? undefined
                                : Number(event.target.value),
                            )
                          }
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="qualifications"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Qualifications</FormLabel>
                    <FormControl>
                      <Textarea
                        rows={3}
                        placeholder={"MBBS\nFCPS (Cardiology)\nFellowship, etc."}
                        {...field}
                      />
                    </FormControl>
                    <FormDescription>One qualification per line.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="space-y-2">
                <FormLabel>Licence documents (HTTPS links)</FormLabel>
                <FormDescription>
                  Upload scans to an image host (e.g. ImgBB) and paste the
                  direct links here.
                </FormDescription>
                {fields.map((field, index) => (
                  <div key={field.id} className="flex gap-2">
                    <FormField
                      control={form.control}
                      name={`licenseDocuments.${index}.url`}
                      render={({ field: itemField }) => (
                        <FormItem className="flex-1">
                          <FormControl>
                            <Input
                              type="url"
                              placeholder="https://…/licence.jpg"
                              {...itemField}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove licence link ${index + 1}`}
                      disabled={fields.length === 1}
                      onClick={() => remove(index)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={fields.length >= 20}
                  onClick={() => append({ url: "" })}
                >
                  <Plus className="h-4 w-4" />
                  Add another link
                </Button>
                <FormField
                  control={form.control}
                  name="licenseDocuments"
                  render={({ fieldState }) =>
                    fieldState.error?.message ? (
                      <p className="text-sm text-destructive">
                        {fieldState.error.message}
                      </p>
                    ) : (
                      <></>
                    )
                  }
                />
              </div>

              <FormField
                control={form.control}
                name="biography"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Biography (optional)</FormLabel>
                    <FormControl>
                      <Textarea
                        rows={4}
                        placeholder="Short professional summary shown on your public profile…"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex flex-wrap items-center gap-3 border-t pt-4">
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  {mode === "apply" ? "Submit application" : "Save changes"}
                </Button>
                {mode === "update" && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setMode("apply")}
                  >
                    Back to apply mode
                  </Button>
                )}
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                  Identity and clinic come from your session — you never type
                  them here.
                </p>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
