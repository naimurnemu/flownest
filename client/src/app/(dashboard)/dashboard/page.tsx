import type { Metadata } from "next";
import { TasksBoardView } from "@/features/tasks";

export const metadata: Metadata = {
  title: "Board | FlowNest",
  description: "Kanban task board across your active workspace projects.",
};

export default function BoardPage() {
  return <TasksBoardView />;
}
