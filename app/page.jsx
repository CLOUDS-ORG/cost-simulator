import { redirect } from "next/navigation";

// The bare address opens the login page. Someone who is already signed in is sent on to the home page (/portal) by the login page itself.
export default function Home() {
  redirect("/login");
}
