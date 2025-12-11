import { json, redirect } from "@remix-run/node";
import type { LoaderFunctionArgs } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import { getChildProfile } from "~/session.server";
import { getRandomImage } from "~/services/media.server";
import { getGreeting } from "~/services/conversation.server";
import PlayInterface from "~/components/PlayInterface";
import type { LearningMode } from "~/types";

export async function loader({ request }: LoaderFunctionArgs) {
  const profile = await getChildProfile(request);

  if (!profile) {
    return redirect("/setup");
  }

  // Start with the first selected mode
  const initialMode = profile.selectedModes[0];

  // Get initial content based on mode
  let initialImage = null;
  if (initialMode === "image-explorer" || initialMode === "partial-reveal") {
    initialImage = await getRandomImage(profile.ageRange);
  }

  const greeting = getGreeting(profile, initialMode);

  return json({
    profile,
    initialMode,
    initialImage,
    greeting,
  });
}

export default function Play() {
  const { profile, initialMode, initialImage, greeting } = useLoaderData<typeof loader>();

  return (
    <PlayInterface
      profile={profile}
      initialMode={initialMode as LearningMode}
      initialImage={initialImage}
      greeting={greeting}
    />
  );
}
