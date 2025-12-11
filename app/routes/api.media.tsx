import { json } from "@remix-run/node";
import type { LoaderFunctionArgs } from "@remix-run/node";
import { getChildProfile } from "~/session.server";
import { getRandomImage, getRandomSound } from "~/services/media.server";
import type { AgeRange } from "~/types";

export async function loader({ request }: LoaderFunctionArgs) {
  const profile = await getChildProfile(request);

  if (!profile) {
    return json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const type = url.searchParams.get("type");
  const ageRange = (url.searchParams.get("ageRange") || profile.ageRange) as AgeRange;

  if (type === "image") {
    const image = await getRandomImage(ageRange);
    return json(image);
  } else if (type === "sound") {
    const sound = getRandomSound(ageRange);
    return json(sound);
  }

  return json({ error: "Invalid type" }, { status: 400 });
}
