import { TaskManagerApp } from "@/components/task-manager/app-shell";
import { TaskProvider } from "@/lib/task-store";

export default function Home() {
  return (
    <TaskProvider>
      <TaskManagerApp />
    </TaskProvider>
  );
}
