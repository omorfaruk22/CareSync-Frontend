"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Search, ShieldCheck, Users } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { DemoNotice } from "@/components/shared/DemoNotice";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { RoleBadge } from "@/components/shared/RoleBadge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDate, getInitials } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";
import { getUsers, updateUserRole } from "@/services/admin.service";
import type { Role, User } from "@/types";
import { useDebounce } from "@/hooks/useDebounce";

const ROLE_OPTIONS: { value: Role | "all"; label: string }[] = [
  { value: "all", label: "All roles" },
  { value: "user", label: "Patient" },
  { value: "operator", label: "Specialist" },
  { value: "admin", label: "Admin" },
];

/** Admin user & role management. */
export function UsersPanel() {
  const queryClient = useQueryClient();
  const { user: currentUser } = useAuth();

  const [search, setSearch] = useState("");
  const [role, setRole] = useState<Role | "all">("all");
  const [page, setPage] = useState(1);
  const [changeFor, setChangeFor] = useState<{ user: User; role: Role } | null>(
    null,
    );
  const [busy, setBusy] = useState(false);

  const debouncedSearch = useDebounce(search, 400);

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ["admin", "users", debouncedSearch, role, page],
    queryFn: () => getUsers({ search: debouncedSearch || undefined, role, page }),
  });

  async function confirmRoleChange() {
    if (!changeFor) return;
    setBusy(true);
    try {
      await updateUserRole(changeFor.user.id, changeFor.role);
      toast.success(
        `${changeFor.user.name} is now ${changeFor.role === "admin" ? "an Admin" : changeFor.role === "operator" ? "a Specialist" : "a Patient"}.`,
      );
      setChangeFor(null);
      await queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    } catch (roleError) {
      toast.error(
        roleError instanceof Error
          ? roleError.message
          : "Could not update the role.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search by name or email…"
            aria-label="Search users"
            className="pl-9"
          />
        </div>
        <Select
          value={role}
          onValueChange={(value) => {
            setRole(value as Role | "all");
            setPage(1);
          }}
        >
          <SelectTrigger className="w-full sm:w-44" aria-label="Filter by role">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ROLE_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {data?.meta?.demo && <DemoNotice />}
      </div>

      {isLoading ? (
        <div className="space-y-3 rounded-xl border bg-card p-4">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="flex items-center gap-3">
              <Skeleton className="h-9 w-9 rounded-full" />
              <Skeleton className="h-4 flex-1" />
              <Skeleton className="h-8 w-32" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          message={
            error instanceof Error
              ? error.message
              : "Users could not be loaded."
          }
          onRetry={() => void refetch()}
          retrying={isFetching}
        />
      ) : data && data.data.length > 0 ? (
        <div className="rounded-xl border bg-card shadow-sm">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead className="hidden sm:table-cell">Joined</TableHead>
                <TableHead>Role</TableHead>
                <TableHead className="text-right">Change role</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.data.map((person) => {
                const isSelf = person.id === currentUser?.id;
                return (
                  <TableRow key={person.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9">
                          <AvatarImage src={person.avatar} alt={person.name} />
                          <AvatarFallback className="text-xs">
                            {getInitials(person.name)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="flex items-center gap-1.5 truncate font-medium">
                            {person.name}
                            {isSelf && (
                              <span className="text-xs text-muted-foreground">
                                (you)
                              </span>
                            )}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {person.email}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground sm:table-cell">
                      {formatDate(person.createdAt)}
                    </TableCell>
                    <TableCell>
                      <RoleBadge role={person.role} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Select
                        value={person.role}
                        onValueChange={(value) =>
                          !isSelf &&
                          setChangeFor({ user: person, role: value as Role })
                        }
                        disabled={isSelf}
                      >
                        <SelectTrigger
                          className="ml-auto h-9 w-40"
                          aria-label={`Change role for ${person.name}`}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="user">Patient</SelectItem>
                          <SelectItem value="operator">Specialist</SelectItem>
                          <SelectItem value="admin">Admin</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      ) : (
        <EmptyState
          icon={Users}
          title="No users found"
          description="Try a different search term or role filter."
        />
      )}

      <Dialog
        open={Boolean(changeFor)}
        onOpenChange={(open) => !busy && !open && setChangeFor(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change user role?</DialogTitle>
            <DialogDescription>
              {changeFor &&
                `${changeFor.user.name} (${changeFor.user.email}) will be granted the "${changeFor.role}" role. Role changes take effect on their next request.`}
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-2 rounded-lg border bg-muted/50 p-3 text-sm">
            <ShieldCheck className="h-4 w-4 text-primary" />
            Admin actions are recorded by the backend audit trail.
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setChangeFor(null)}
              disabled={busy}
            >
              Cancel
            </Button>
            <Button onClick={() => void confirmRoleChange()} disabled={busy}>
              {busy ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Updating…
                </>
              ) : (
                "Apply role change"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
