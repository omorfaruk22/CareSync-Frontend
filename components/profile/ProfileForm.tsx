"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Camera, Loader2, Save, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { RoleBadge } from "@/components/shared/RoleBadge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import { getInitials } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";
import { profileSchema, type ProfileFormValues } from "@/schemas/profile.schema";
import {
  updateProfile,
  uploadImageToImgBB,
} from "@/services/profile.service";

/** Profile management form with ImgBB avatar upload. */
export function ProfileForm() {
  const { user, isLoading, patchUser, refreshUser } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: "", phone: "", bio: "", avatar: "" },
    mode: "onBlur",
  });

  const {
    formState: { isSubmitting },
  } = form;

  // Hydrate the form once the session user is available.
  useEffect(() => {
    if (!user) return;
    form.reset({
      name: user.name ?? "",
      phone: user.phone ?? "",
      bio: user.bio ?? "",
      avatar: user.avatar ?? "",
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  async function handleFileUpload(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be smaller than 5 MB.");
      return;
    }

    setUploading(true);
    try {
      const url = await uploadImageToImgBB(file);
      form.setValue("avatar", url, { shouldDirty: true, shouldValidate: true });
      toast.success("Image uploaded — save your profile to apply it.");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Image upload failed.",
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function onSubmit(values: ProfileFormValues) {
    try {
      await updateProfile({
        name: values.name,
        phone: values.phone || undefined,
        bio: values.bio || undefined,
        avatar: values.avatar || undefined,
      });
      patchUser({
        name: values.name,
        phone: values.phone || undefined,
        bio: values.bio || undefined,
        avatar: values.avatar || undefined,
      });
      toast.success("Profile updated successfully.");
      await refreshUser();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not update the profile.",
      );
    }
  }

  const watchedAvatar = useWatch({ control: form.control, name: "avatar" });

  if (isLoading || !user) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-4">
          <div className="h-20 w-20 animate-shimmer rounded-full bg-muted" />
          <div className="flex-1 space-y-2">
            <div className="h-5 w-48 animate-shimmer rounded bg-muted" />
            <div className="h-4 w-32 animate-shimmer rounded bg-muted" />
          </div>
        </div>
        <div className="h-10 w-full animate-shimmer rounded-md bg-muted" />
        <div className="h-10 w-full animate-shimmer rounded-md bg-muted" />
        <div className="h-28 w-full animate-shimmer rounded-md bg-muted" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Identity summary */}
      <div className="flex flex-wrap items-center gap-4 rounded-xl border bg-card p-5">
        <Avatar className="h-20 w-20 border-2 border-primary/15">
          <AvatarImage
            src={watchedAvatar || user.avatar}
            alt={user.name}
          />
          <AvatarFallback className="bg-primary/10 text-xl text-primary">
            {getInitials(user.name)}
          </AvatarFallback>
        </Avatar>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold">{user.name}</h2>
            <RoleBadge role={user.role} />
          </div>
          <p className="truncate text-sm text-muted-foreground">{user.email}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Email and role are managed by CareSync and cannot be edited here.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={(event) => void handleFileUpload(event)}
            className="hidden"
            aria-label="Choose avatar image"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
          >
            {uploading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Uploading…
              </>
            ) : (
              <>
                <Camera className="h-4 w-4" />
                Upload new photo
              </>
            )}
          </Button>
          <p className="text-center text-[11px] text-muted-foreground">
            Stored via ImgBB
          </p>
        </div>
      </div>

      {/* Form */}
      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
          className="space-y-4"
          aria-label="Profile settings form"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Full name</FormLabel>
                  <FormControl>
                    <Input autoComplete="name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Phone number</FormLabel>
                  <FormControl>
                    <Input
                      type="tel"
                      placeholder="+8801XXXXXXXXX"
                      autoComplete="tel"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="avatar"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Avatar image URL</FormLabel>
                <FormControl>
                  <div className="relative">
                    <Upload className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      type="url"
                      placeholder="https://example.com/photo.jpg"
                      className="pl-9"
                      {...field}
                    />
                  </div>
                </FormControl>
                <FormDescription>
                  Paste a direct image link, or upload a photo with the button
                  above — uploads are stored on ImgBB.
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="bio"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Bio</FormLabel>
                <FormControl>
                  <Textarea
                    rows={4}
                    maxLength={500}
                    placeholder="A short introduction shown on your profile…"
                    {...field}
                  />
                </FormControl>
                <FormDescription>
                  {`${(field.value ?? "").length}/500 characters`}
                </FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving…
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save changes
              </>
            )}
          </Button>
        </form>
      </Form>
    </div>
  );
}
