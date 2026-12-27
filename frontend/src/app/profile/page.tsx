
"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

import {
  apiGet,
  apiPatch,
  createBrowserApiClient,
} from "@/lib/api-client";

import { cn } from "@/lib/utils";
import { Show, useAuth } from "@clerk/nextjs";
import { zodResolver } from "@hookform/resolvers/zod";
import { Save, User } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

// Validation
const optionalText = z
  .string()
  .trim()
  .transform((value) => (value === "" ? undefined : value))
  .optional();

const ProfileSchema = z.object({
  displayName: optionalText,
  handle: optionalText,
  bio: optionalText,
  avatarUrl: z
    .union([
      z.literal(""),
      z.string().trim().url("Enter a valid avatar URL"),
    ])
    .optional()
    .transform((value) => (value === "" ? undefined : value)),
});

type ProfileFormInput = z.input<typeof ProfileSchema>;
type ProfileFormOutput = z.output<typeof ProfileSchema>;

type UserResponse = {
  id: number;
  clerkUserId: string;
  displayName: string | null;
  email: string | null;
  handle: string | null;
  avatarUrl: string | null;
  bio: string | null;
};

function ProfilePage() {
  const { getToken, isLoaded, isSignedIn } = useAuth();

  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const apiClient = useMemo(
    () => createBrowserApiClient(getToken),
    [getToken]
  );

  const form = useForm<ProfileFormInput, unknown, ProfileFormOutput>({
    resolver: zodResolver(ProfileSchema),
    defaultValues: {
      displayName: "",
      handle: "",
      bio: "",
      avatarUrl: "",
    },
  });

  // Fetch profile
  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;

    let isMounted = true;

    async function loadProfile() {
      try {
        setIsLoading(true);

        const user = await apiGet<UserResponse>(
          apiClient,
          "/api/me"
        );

        if (!isMounted) return;

        form.reset({
          displayName: user.displayName ?? "",
          handle: user.handle ?? "",
          bio: user.bio ?? "",
          avatarUrl: user.avatarUrl ?? "",
        });
      } catch (error) {
        console.error("Failed to load profile:", error);

        if (isMounted) {
          toast.error("Failed to load profile", {
            description: "Please refresh and try again.",
          });
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadProfile();

    return () => {
      isMounted = false;
    };
  }, [isLoaded, isSignedIn, apiClient, form]);

  // Update profile
  async function onSubmit(values: ProfileFormOutput) {
    try {
      setIsSaving(true);

      const payload = {
        displayName: values.displayName ?? "",
        handle: values.handle?.toLowerCase() ?? "",
        bio: values.bio ?? "",
        avatarUrl: values.avatarUrl ?? "",
      };

      const user = await apiPatch<typeof payload, UserResponse>(
        apiClient,
        "/api/me",
        payload
      );

      form.reset({
        displayName: user.displayName ?? "",
        handle: user.handle ?? "",
        bio: user.bio ?? "",
        avatarUrl: user.avatarUrl ?? "",
      });

      toast.success("Profile updated successfully", {
        description: "Your changes have been saved.",
      });
    } catch (error) {
      console.error("Failed to update profile:", error);

      toast.error("Profile update failed", {
        description: "Please check your details and try again.",
      });
    } finally {
      setIsSaving(false);
    }
  }

  const displayNameValue = form.watch("displayName");
  const handleValue = form.watch("handle");
  const avatarUrlValue = form.watch("avatarUrl");

  const errors = form.formState.errors;

  // Clerk loading state
  if (!isLoaded) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        Checking authentication...
      </div>
    );
  }

  return (
    <>
      <Show when="signed-out">
        <div className="flex min-h-screen items-center justify-center">
          Please sign in to view your profile.
        </div>
      </Show>

      <Show when="signed-in">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-8">

          {/* Header */}
          <div>
            <h1 className="flex items-center gap-2 text-3xl font-bold tracking-tight text-foreground">
              <User className="h-8 w-8 text-primary" />
              Profile Settings
            </h1>

            <p className="mt-1 text-sm text-muted-foreground">
              Manage your profile information
            </p>
          </div>

          {/* Profile Preview */}
          <Card className="border-border/70 bg-card">
            <CardHeader className="pb-4">
              <div className="flex items-start gap-6">

                <Avatar className="h-20 w-20">
                  <AvatarImage
                    src={avatarUrlValue || undefined}
                    alt={displayNameValue || "Profile"}
                  />

                  <AvatarFallback>
                    <User className="h-8 w-8" />
                  </AvatarFallback>
                </Avatar>

                <div className="flex-1">
                  <CardTitle className="text-2xl text-foreground">
                    {displayNameValue || "Your display name"}
                  </CardTitle>

                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        "rounded-full px-3 py-1 text-xs font-medium",
                        handleValue
                          ? "bg-primary/10 text-primary"
                          : "bg-accent text-accent-foreground"
                      )}
                    >
                      {handleValue ? `@${handleValue}` : "@handle"}
                    </span>
                  </div>
                </div>

              </div>
            </CardHeader>
          </Card>

          {/* Edit Profile */}
          <Card className="border-border/70 bg-card">
            <CardHeader>
              <CardTitle className="text-lg text-foreground">
                Edit Profile
              </CardTitle>
            </CardHeader>

            <CardContent>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-6"
              >

                <div className="grid gap-6 md:grid-cols-2">

                  {/* Display Name */}
                  <div className="space-y-2">
                    <label
                      htmlFor="displayName"
                      className="text-sm font-semibold text-foreground"
                    >
                      Display Name
                    </label>

                    <Input
                      id="displayName"
                      placeholder="Sangam Mukherjee"
                      {...form.register("displayName")}
                      disabled={isLoading || isSaving}
                      className="mt-2 border-border bg-background/60 text-sm"
                    />

                    {errors.displayName && (
                      <p className="text-sm text-destructive">
                        {errors.displayName.message}
                      </p>
                    )}
                  </div>

                  {/* Handle */}
                  <div className="space-y-2">
                    <label
                      htmlFor="handle"
                      className="text-sm font-semibold text-foreground"
                    >
                      Handle
                    </label>

                    <Input
                      id="handle"
                      placeholder="@sangam"
                      {...form.register("handle")}
                      disabled={isLoading || isSaving}
                      className="mt-2 border-border bg-background/60 text-sm"
                    />

                    {errors.handle && (
                      <p className="text-sm text-destructive">
                        {errors.handle.message}
                      </p>
                    )}
                  </div>

                  {/* Bio */}
                  <div className="space-y-2 md:col-span-2">
                    <label
                      htmlFor="bio"
                      className="text-sm font-semibold text-foreground"
                    >
                      Bio
                    </label>

                    <Textarea
                      id="bio"
                      placeholder="Tell about yourself..."
                      rows={4}
                      {...form.register("bio")}
                      disabled={isLoading || isSaving}
                      className="mt-2 border-border bg-background/60 text-sm"
                    />

                    {errors.bio && (
                      <p className="text-sm text-destructive">
                        {errors.bio.message}
                      </p>
                    )}
                  </div>

                </div>

                {/* Avatar URL */}
                <div className="space-y-2">
                  <label
                    htmlFor="avatarUrl"
                    className="text-sm font-semibold text-foreground"
                  >
                    Avatar URL
                  </label>

                  <Input
                    id="avatarUrl"
                    placeholder="https://example.com/avatar.png"
                    {...form.register("avatarUrl")}
                    disabled={isLoading || isSaving}
                    className="mt-2 border-border bg-background/60 text-sm"
                  />

                  {errors.avatarUrl && (
                    <p className="text-sm text-destructive">
                      {errors.avatarUrl.message}
                    </p>
                  )}
                </div>

                {/* Submit */}
                <CardFooter className="p-0">
                  <Button
                    type="submit"
                    disabled={isLoading || isSaving}
                    className="min-w-37.5 bg-primary text-primary-foreground hover:bg-primary/90"
                  >
                    <Save className="mr-2 h-4 w-4" />

                    {isSaving ? "Saving..." : "Save Changes"}
                  </Button>
                </CardFooter>

              </form>
            </CardContent>
          </Card>

        </div>
      </Show>
    </>
  );
}

export default ProfilePage;
