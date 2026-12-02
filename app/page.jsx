import { redirect } from "next/navigation";

// The bare address goes through the login page: signed-in people are sent straight on to their start page
// (the Dashboard if they may open it, otherwise the welcome page); everyone else sees the sign-in form.
export default function Home() {
  redirect("/login");
}
