"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Pencil, Plus, Tags } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { ErrorState } from "@/components/shared/ErrorState";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/lib/api-client";
import {
  departmentSchema,
  type DepartmentFormValues,
} from "@/schemas/department.schema";
import { getDepartments } from "@/services/departments.service";
import {
  createDepartment,
  updateDepartment,
} from "@/services/admin.service";
import type { Department } from "@/types";

/**
 * Admin "Departments" — manage the platform's specialty categories
 * (assignment requirement: admins manage categories/departments).
 *
 * Backend contract: POST /admin/departments + PATCH /admin/departments/:id
 * (strict `{ name, description?, active? }`). The public GET only returns
 * active rows, so an inactive department leaves this list after saving —
 * there is no admin list-all or delete endpoint (documented limitation).
 */
export function DepartmentsPanel() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Department | null>(null);

  const query = useQuery({
    queryKey: ["departments"],
    queryFn: () => getDepartments(),
  });

  const form = useForm<DepartmentFormValues>({
    resolver: zodResolver(departmentSchema),
    defaultValues: { name: "", description: "", active: true },
    mode: "onBlur",
  });

  const {
    formState: { isSubmitting },
  } = form;

  function openCreate() {
    setEditing(null);
    form.reset({ name: "", description: "", active: true });
    setDialogOpen(true);
  }

  function openEdit(department: Department) {
    setEditing(department);
    form.reset({
      name: department.name,
      description: department.description ?? "",
      active: true, // the list only contains active rows
    });
    setDialogOpen(true);
  }

  async function onSubmit(values: DepartmentFormValues) {
    const payload = {
      name: values.name,
      ...(values.description ? { description: values.description } : {}),
      active: values.active,
    };
    try {
      if (editing) {
        await updateDepartment(editing.id, payload);
        toast.success(
          values.active
            ? "Department updated."
            : "Department updated — it is now inactive and no longer listed.",
        );
      } else {
        await createDepartment(payload);
        toast.success("Department created.");
      }
      await queryClient.invalidateQueries({ queryKey: ["departments"] });
      setDialogOpen(false);
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Could not save the department.",
      );
    }
  }

  if (query.isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="h-28 w-full animate-pulse rounded-xl border bg-card"
          />
        ))}
      </div>
    );
  }

  if (query.isError) {
    return (
      <ErrorState
        message={
          query.error instanceof Error
            ? query.error.message
            : "Departments could not be loaded."
        }
        onRetry={() => void query.refetch()}
        retrying={query.isFetching}
      />
    );
  }

  const departments = query.data?.data ?? [];
  const isDemo = Boolean(query.data?.demo);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Department categories</h2>
          <p className="text-sm text-muted-foreground">
            {departments.length} active department
            {departments.length === 1 ? "" : "s"} shown to patients. Deactivating
            one hides it from the public catalog.
          </p>
        </div>
        <Button onClick={openCreate} disabled={isDemo}>
          <Plus className="h-4 w-4" />
          New department
        </Button>
      </div>

      {isDemo && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/8 p-4 text-sm text-amber-700 dark:text-amber-400">
          The backend is unreachable — showing offline demo categories.
          Department management needs the live backend.
        </div>
      )}

      {departments.length === 0 ? (
        <div className="rounded-xl border bg-card p-10 text-center">
          <Tags className="mx-auto h-8 w-8 text-muted-foreground/60" />
          <h3 className="mt-3 text-base font-semibold">No departments yet</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Create the first specialty category for patients to browse.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {departments.map((department) => (
            <div
              key={department.id}
              className="flex flex-col justify-between rounded-xl border bg-card p-4 shadow-sm"
            >
              <div>
                <p className="font-semibold">{department.name}</p>
                <p className="mt-1 line-clamp-3 text-sm text-muted-foreground">
                  {department.description || "No description yet."}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="mt-4 self-start"
                disabled={isDemo}
                onClick={() => openEdit(department)}
              >
                <Pencil className="h-4 w-4" />
                Edit
              </Button>
            </div>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit department" : "New department"}
            </DialogTitle>
            <DialogDescription>
              Specialty categories power the catalog, filters and booking
              flows across CareSync.
            </DialogDescription>
          </DialogHeader>

          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="space-y-4"
              noValidate
            >
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Cardiology" {...field} />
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
                    <FormLabel>Description (optional)</FormLabel>
                    <FormControl>
                      <Textarea
                        rows={3}
                        placeholder="What this specialty covers…"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="active"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3">
                    <div className="space-y-0.5">
                      <FormLabel>Active</FormLabel>
                      <FormDescription>
                        Active departments appear in patient-facing lists.
                      </FormDescription>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDialogOpen(false)}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  {editing ? "Save changes" : "Create department"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
