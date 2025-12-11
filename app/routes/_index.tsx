import { redirect } from "@remix-run/node";
import type { LoaderFunctionArgs } from "@remix-run/node";

export async function loader({ request }: LoaderFunctionArgs) {
  // Check if setup is completed via session/cookie
  // For MVP, always redirect to setup
  return redirect("/setup");
}
