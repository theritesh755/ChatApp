
'use client';

import { createBrowserApiClient, apiGet } from "@/lib/api-client";
import { useAuth } from "@clerk/nextjs";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

const optionalText = z
  .string()
  .transform((value) => value.trim())
  .transform((value) => (value === "" ? undefined : value))
  .optional();

const profileSchema = z.object({
  displayName: optionalText,
  handle: optionalText,
  bio: optionalText,
  avatarUrl: optionalText,
});

type ProfileFormValues = z.infer<typeof profileSchema>;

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
  const { getToken } = useAuth();

  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const apiClient = useMemo(
    () => createBrowserApiClient(getToken),
    [getToken]
  );

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      displayName: "",
      handle: "",
      bio: "",
      avatarUrl: "",
    },
  });

  useEffect(() => {
    let isMounted = true;

    async function loadProfile() {
      try {
        setIsLoading(true);

        const getUser = await apiGet<UserResponse>(
          apiClient,
          "/api/me"
        );

        if (!isMounted) return;

        form.reset({
          displayName: getUser.displayName ?? "",
          handle: getUser.handle ?? "",
          bio: getUser.bio ?? "",
          avatarUrl: getUser.avatarUrl ?? "",
        });

      } catch (err) {
        console.error("Failed to load profile:", err);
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
  }, [apiClient, form]);

  return (
    <div>
      {isLoading ? "Loading profile..." : "Profile"}
    </div>
  );
}

export default ProfilePage;
