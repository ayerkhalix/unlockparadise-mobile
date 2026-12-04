import { WelcomeScreen } from "@/features/welcome/welcome-screen";
import { WelcomeEntry } from "@/features/welcome/welcome-entry";
import { useWelcome } from "@/lib/startup/welcome-store";

export default function Welcome() {
  return useWelcome().entryOffered ? <WelcomeEntry /> : <WelcomeScreen />;
}
