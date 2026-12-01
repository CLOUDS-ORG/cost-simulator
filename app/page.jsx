import { redirect } from "next/navigation";

// The bare address opens the home page; the login page is /login and the Cost simulator is at /cost-simulator.
export default function Home() {
  redirect("/portal");
}
