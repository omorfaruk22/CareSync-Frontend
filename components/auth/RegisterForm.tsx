"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Check,
  X,
  Loader2,
  UserPlus,
  Stethoscope,
  UserRound,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { GoogleButton } from "@/components/auth/GoogleButton";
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
import { Separator } from "@/components/ui/separator";
import {
  hasLowercase,
  hasMinLength,
  hasUppercase,
  registerSchema,
  type RegisterFormValues,
} from "@/schemas/auth.schema";
import { dashboardPathFor, useAuth } from "@/providers/AuthProvider";
import { cn } from "@/lib/utils";

function PasswordRule({
  valid,
  label,
}: {
  valid: boolean;
  label: string;
}) {
  return (
    <li
      className={cn(
        "flex items-center gap-1.5 text-xs transition-colors",
        valid ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground",
      )}
    >
      {valid ? (
        <Check className="h-3.5 w-3.5" />
      ) : (
        <X className="h-3.5 w-3.5" />
      )}
      {label}
    </li>
  );
}

/** Registration form connected to POST /auth/register. */
export function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isLoading, register } = useAuth();

  const nextPath = searchParams.get("next");

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      role: "user",
      profileImage: "",
    },
    mode: "onBlur",
  });

  const {
    formState: { isSubmitting },
  } = form;

  const watchedPassword = useWatch({ control: form.control, name: "password" });
  const watchedRole = useWatch({ control: form.control, name: "role" });

  const rules = useMemo(
    () => [
      {
        valid: hasMinLength(watchedPassword ?? ""),
        label: "At least 6 characters",
      },
      {
        valid: hasUppercase(watchedPassword ?? ""),
        label: "One uppercase letter",
      },
      {
        valid: hasLowercase(watchedPassword ?? ""),
        label: "One lowercase letter",
      },
    ],
    [watchedPassword],
  );

  useEffect(() => {
    if (isLoading || !user) return;
    const target =
      nextPath && nextPath.startsWith("/")
        ? nextPath
        : dashboardPathFor(user.role);
    router.replace(target);
  }, [user, isLoading, nextPath, router]);

  async function onSubmit(values: RegisterFormValues) {
    try {
      const created = await register({
        name: values.name,
        email: values.email,
        password: values.password,
        role: values.role,
        profileImage: values.profileImage || undefined,
      });
      toast.success(`Welcome to CareSync, ${created.name}!`);
      const target =
        nextPath && nextPath.startsWith("/")
          ? nextPath
          : dashboardPathFor(created.role);
      router.replace(target);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Registration failed. Please try again.",
      );
    }
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        noValidate
        className="space-y-4"
        aria-label="Registration form"
      >
        {/* Role selection */}
        <FormField
          control={form.control}
          name="role"
          render={({ field }) => (
            <FormItem>
              <FormLabel>I am joining as</FormLabel>
              <FormControl>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2" role="radiogroup">
                  {(
                    [
                      {
                        value: "user" as const,
                        label: "Patient",
                        icon: UserRound,
                        hint: "Book consultations",
                      },
                      {
                        value: "operator" as const,
                        label: "Doctor / Operator",
                        icon: Stethoscope,
                        hint: "Manage schedule & patients",
                      },
                    ]
                  ).map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={field.value === option.value}
                      onClick={() => field.onChange(option.value)}
                      className={cn(
                        "cursor-pointer rounded-lg border p-3 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
                        field.value === option.value
                          ? "border-primary bg-primary/8"
                          : "bg-card hover:bg-accent",
                      )}
                    >
                      <option.icon
                        className={cn(
                          "h-4 w-4",
                          field.value === option.value
                            ? "text-primary"
                            : "text-muted-foreground",
                        )}
                      />
                      <span className="mt-1.5 block text-sm font-semibold">
                        {option.label}
                      </span>
                      <span className="block text-[11px] text-muted-foreground">
                        {option.hint}
                      </span>
                    </button>
                  ))}
                </div>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Full name</FormLabel>
              <FormControl>
                <Input
                  placeholder="e.g. Nusrat Jahan"
                  autoComplete="name"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email address</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Password</FormLabel>
              <FormControl>
                <Input
                  type="password"
                  placeholder="Create a strong password"
                  autoComplete="new-password"
                  {...field}
                />
              </FormControl>
              <ul className="space-y-1 pt-1">
                {rules.map((rule) => (
                  <PasswordRule key={rule.label} {...rule} />
                ))}
              </ul>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="profileImage"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Profile image URL (optional)</FormLabel>
              <FormControl>
                <Input
                  type="url"
                  placeholder="https://example.com/your-photo.jpg"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                Paste a direct image link — you can update it later from
                Profile Settings.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Creating account…
            </>
          ) : (
            <>
              <UserPlus className="h-4 w-4" />
              Create account
              {watchedRole === "operator" ? " (Specialist)" : ""}
            </>
          )}
        </Button>

        <div className="relative">
          <Separator />
          <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-card px-2 text-xs text-muted-foreground">
            or
          </span>
        </div>

        <GoogleButton label="Sign up with Google" />
      </form>
    </Form>
  );
}
