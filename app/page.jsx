import { redirect } from "next/navigation";

// The bare address opens the home page; the Cost simulator (and its login) live at /cost-simulator.
export default function Home() {
  redirect("/portal");
}
