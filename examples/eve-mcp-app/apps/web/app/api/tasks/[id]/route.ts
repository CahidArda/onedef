import { NextResponse } from "next/server";
import { deleteTask, updateTask } from "@/lib/tasks";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;
  const body = (await request.json()) as { title?: unknown; done?: unknown };
  const patch = {
    ...(typeof body.title === "string" ? { title: body.title } : {}),
    ...(typeof body.done === "boolean" ? { done: body.done } : {}),
  };
  const task = await updateTask(id, patch);
  return task ? NextResponse.json(task) : NextResponse.json({ error: "no such task" }, { status: 404 });
}

export async function DELETE(_request: Request, { params }: Params) {
  const { id } = await params;
  return (await deleteTask(id))
    ? new NextResponse(null, { status: 204 })
    : NextResponse.json({ error: "no such task" }, { status: 404 });
}
