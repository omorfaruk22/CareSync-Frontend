"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarDays,
  CalendarPlus,
  Clock,
  Loader2,
  MonitorPlay,
  Pencil,
  Plus,
  Stethoscope,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { zodResolver } from "@hookform/resolvers/zod";

import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { Badge } from "@/components/ui/badge";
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
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { formatBdt, formatDate } from "@/lib/utils";
import {
  createSlot,
  deleteSlot,
  getMySlots,
  updateSlot,
} from "@/services/slots.service";
import { slotSchema, type SlotFormValues } from "@/schemas/slot.schema";
import type { Slot } from "@/types";

function todayIso(): string {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

function SlotDialog({
  open,
  onOpenChange,
  slot,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  slot?: Slot | null;
}) {
  const queryClient = useQueryClient();

  const form = useForm<SlotFormValues>({
    resolver: zodResolver(slotSchema),
    defaultValues: slot
      ? {
          date: slot.date.slice(0, 10),
          startTime: slot.startTime,
          endTime: slot.endTime,
          fee: slot.fee,
          mode: slot.mode,
        }
      : {
          date: todayIso(),
          startTime: "",
          endTime: "",
          fee: 800,
          mode: "in-person",
        },
    mode: "onBlur",
  });

  const {
    formState: { isSubmitting },
  } = form;

  async function onSubmit(values: SlotFormValues) {
    try {
      if (slot) {
        await updateSlot(slot.id, values);
        toast.success("Slot updated.");
      } else {
        await createSlot(values);
        toast.success("Consultation slot created.");
      }
      await queryClient.invalidateQueries({ queryKey: ["slots", "me"] });
      onOpenChange(false);
      form.reset();
    } catch (error) {
      // Backend validation (e.g. overlapping slots) surfaces here.
      toast.error(
        error instanceof Error ? error.message : "Could not save the slot.",
      );
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{slot ? "Edit slot" : "Create a slot"}</DialogTitle>
          <DialogDescription>
            Your doctor identity and clinic affiliation are taken from your
            session automatically.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            noValidate
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Date</FormLabel>
                  <FormControl>
                    <Input type="date" min={todayIso()} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="startTime"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Start time</FormLabel>
                    <FormControl>
                      <Input type="time" {...field} />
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
                    <FormLabel>End time</FormLabel>
                    <FormControl>
                      <Input type="time" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="fee"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Consultation fee (৳)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min={100}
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
                name="mode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Mode</FormLabel>
                    <Select
                      value={field.value}
                      onValueChange={(value) =>
                        field.onChange(value as SlotFormValues["mode"])
                      }
                    >
                      <FormControl>
                        <SelectTrigger className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="in-person">In-Person</SelectItem>
                        <SelectItem value="online">Online</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving…
                  </>
                ) : slot ? (
                  "Save changes"
                ) : (
                  "Create slot"
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

/** Operator schedule panel: create / edit / remove consultation slots. */
export function SchedulePanel() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Slot | null>(null);
  const [deleting, setDeleting] = useState<Slot | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [filterDate, setFilterDate] = useState("");

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ["slots", "me", filterDate],
    queryFn: () => getMySlots(filterDate || undefined),
  });

  const slots = data?.data ?? [];

  async function confirmDelete() {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await deleteSlot(deleting.id);
      toast.success("Slot removed.");
      setDeleting(null);
      await queryClient.invalidateQueries({ queryKey: ["slots", "me"] });
    } catch (deleteError) {
      toast.error(
        deleteError instanceof Error
          ? deleteError.message
          : "Could not remove the slot.",
      );
    } finally {
      setDeleteBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="slot-date-filter" className="text-sm font-medium">
            Show date:
          </label>
          <Input
            id="slot-date-filter"
            type="date"
            value={filterDate}
            onChange={(event) => setFilterDate(event.target.value)}
            className="h-9 w-40"
          />
          {filterDate && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setFilterDate("")}
            >
              Clear
            </Button>
          )}
        </div>

        <Button
          onClick={() => {
            setEditing(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          New slot
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="flex items-center gap-4 rounded-xl border bg-card p-4"
            >
              <Skeleton className="h-10 w-10 rounded-lg" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-3 w-32" />
              </div>
              <Skeleton className="h-8 w-24" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          message={
            error instanceof Error
              ? error.message
              : "Your schedule could not be loaded."
          }
          onRetry={() => void refetch()}
          retrying={isFetching}
        />
      ) : slots.length > 0 ? (
        <ul className="space-y-3">
          {slots.map((slot) => (
            <li
              key={slot.id}
              className="flex flex-wrap items-center gap-4 rounded-xl border bg-card p-4 shadow-sm"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <CalendarDays className="h-5 w-5" />
              </span>

              <div className="min-w-44 flex-1">
                <p className="font-semibold">{formatDate(slot.date)}</p>
                <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" />
                  {slot.startTime} – {slot.endTime}
                </p>
              </div>

              <Badge variant="muted" className="gap-1">
                {slot.mode === "online" ? (
                  <MonitorPlay className="h-3 w-3" />
                ) : (
                  <Stethoscope className="h-3 w-3" />
                )}
                {slot.mode === "online" ? "Online" : "In-Person"}
              </Badge>

              <span className="w-20 text-right font-semibold">
                {formatBdt(slot.fee)}
              </span>

              <Badge variant={slot.isBooked ? "info" : "success"}>
                {slot.isBooked ? "Booked" : "Open"}
              </Badge>

              <div className="flex gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setEditing(slot);
                    setDialogOpen(true);
                  }}
                  aria-label={`Edit slot ${slot.startTime}`}
                >
                  <Pencil className="h-4 w-4" />
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:bg-destructive/10"
                  onClick={() => setDeleting(slot)}
                  aria-label={`Delete slot ${slot.startTime}`}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={CalendarPlus}
          title={filterDate ? "No slots on this date" : "No slots yet"}
          description={
            filterDate
              ? "Try another date or clear the filter to see your full schedule."
              : "Create your first consultation slot — patients can book it immediately after it goes live."
          }
          actionLabel={filterDate ? undefined : "Create a slot"}
          onAction={
            filterDate
              ? undefined
              : () => {
                  setEditing(null);
                  setDialogOpen(true);
                }
          }
        />
      )}

      <SlotDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        slot={editing}
      />

      {/* Delete confirmation dialog */}
      <Dialog
        open={Boolean(deleting)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !deleteBusy) setDeleting(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove this slot?</DialogTitle>
            <DialogDescription>
              {deleting &&
                `${formatDate(deleting.date)}, ${deleting.startTime} – ${deleting.endTime} will be removed from your schedule.`}
            </DialogDescription>
          </DialogHeader>
          {deleting?.isBooked && (
            <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-400">
              This slot already has a booking. Removing it may cancel the
              appointment — the backend will enforce its own rules.
            </p>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleting(null)}
              disabled={deleteBusy}
            >
              Keep slot
            </Button>
            <Button
              variant="destructive"
              onClick={() => void confirmDelete()}
              disabled={deleteBusy}
            >
              {deleteBusy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Removing…
                </>
              ) : (
                "Remove slot"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
