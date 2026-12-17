"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LifeBuoy, Loader2, Mail, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ErrorState } from "@/components/shared/ErrorState";
import { formatDate } from "@/lib/utils";
import {
  getTickets,
  updateTicketStatus,
  type AdminTicket,
} from "@/services/admin.service";

const STATUS_STYLES: Record<AdminTicket["status"], string> = {
  open: "border-primary/30 bg-primary/10 text-primary",
  "in-progress": "border-amber-500/30 bg-amber-500/10 text-amber-600",
  closed: "border-emerald-500/30 bg-emerald-500/10 text-emerald-600",
};

const NEXT_STATUS: Record<
  AdminTicket["status"],
  { label: string; value: AdminTicket["status"] }[]
> = {
  open: [
    { label: "Mark in progress", value: "in-progress" },
    { label: "Close", value: "closed" },
  ],
  "in-progress": [{ label: "Close ticket", value: "closed" }],
  closed: [{ label: "Reopen", value: "open" }],
};

/**
 * Admin support-ticket queue — tickets arrive from the public contact form
 * (POST /contact) and are triaged here (PATCH /admin/tickets/:id).
 */
export function TicketsPanel() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["admin", "tickets"],
    queryFn: () => getTickets(),
  });

  const mutation = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: AdminTicket["status"];
    }) => updateTicketStatus(id, status),
    onSuccess: async (_data, variables) => {
      toast.success(
        variables.status === "closed"
          ? "Ticket closed."
          : `Ticket marked ${variables.status}.`,
      );
      await queryClient.invalidateQueries({ queryKey: ["admin", "tickets"] });
    },
    onError: (error) => {
      toast.error(error.message || "Could not update the ticket.");
    },
  });

  if (query.isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="h-32 w-full animate-pulse rounded-xl border bg-card" />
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
            : "Support tickets could not be loaded."
        }
        onRetry={() => void query.refetch()}
        retrying={query.isFetching}
      />
    );
  }

  const tickets = query.data?.data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Support tickets</h2>
          <p className="text-sm text-muted-foreground">
            {tickets.length} ticket{tickets.length === 1 ? "" : "s"} from the
            public contact form.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
        >
          {query.isFetching ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
          Refresh
        </Button>
      </div>

      {tickets.length === 0 ? (
        <div className="rounded-xl border bg-card p-10 text-center">
          <LifeBuoy className="mx-auto h-8 w-8 text-muted-foreground/60" />
          <h3 className="mt-3 text-base font-semibold">No tickets yet</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Messages sent through the contact page will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {tickets.map((ticket) => (
            <Card key={ticket.id}>
              <CardHeader className="pb-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">{ticket.subject}</CardTitle>
                    <CardDescription className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span>
                        {ticket.name} · {ticket.email}
                      </span>
                      <span className="flex items-center gap-1">
                        <Mail className="h-3 w-3" />
                        {formatDate(ticket.createdAt)}
                      </span>
                    </CardDescription>
                  </div>
                  <Badge
                    variant="outline"
                    className={STATUS_STYLES[ticket.status]}
                  >
                    {ticket.status === "in-progress"
                      ? "In progress"
                      : ticket.status === "open"
                        ? "Open"
                        : "Closed"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="flex flex-wrap items-end justify-between gap-3">
                <p className="max-w-3xl whitespace-pre-wrap rounded-lg bg-muted p-3 text-sm text-foreground">
                  {ticket.message}
                </p>
                <div className="flex gap-2">
                  {NEXT_STATUS[ticket.status].map((action) => (
                    <Button
                      key={action.value}
                      size="sm"
                      variant={
                        action.value === "closed" ? "outline" : "default"
                      }
                      disabled={
                        mutation.isPending &&
                        mutation.variables?.id === ticket.id
                      }
                      onClick={() =>
                        mutation.mutate({
                          id: ticket.id,
                          status: action.value,
                        })
                      }
                    >
                      {mutation.isPending &&
                        mutation.variables?.id === ticket.id && (
                          <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                        )}
                      {action.label}
                    </Button>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
