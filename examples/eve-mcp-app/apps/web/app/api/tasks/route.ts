import { NextResponse } from "next/server";
import { addTask, listTasks } from "@/lib/tasks";

export async function GET() {
  return NextResponse.json(await listTasks());
}

export async function POST(request: Request) {
  const { title } = (await request.json()) as { title?: unknown };
  if (typeof title !== "string" || !title.trim()) {
    return NextResponse.json({ error: "title is required" }, { status: 400 });
  }
  return NextResponse.json(await addTask(title.trim()), { status: 201 });
}
