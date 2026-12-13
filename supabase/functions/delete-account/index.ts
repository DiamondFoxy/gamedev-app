import { checked, cors, requireUser, service } from "../_shared/server.ts";
Deno.serve(async (request) => {
  const headers = cors(request);
  if (request.method === "OPTIONS")
    return new Response(null, { status: 204, headers });
  const reply = (body: unknown, status = 200) =>
    Response.json(body, { status, headers });
  if (request.method !== "POST")
    return reply({ error: "Method not allowed" }, 405);
  try {
    const user = await requireUser(request);
    if (!user) return reply({ error: "Sign in required" }, 401);
    const { confirm } = await request.json();
    if (confirm !== "DELETE")
      return reply({ error: "Confirm account deletion" }, 400);
    const client = service();
    const storage = client.storage.from("avatars");
    const objects = await checked(storage.list(user.id, { limit: 100 }));
    if (objects?.length)
      await checked(
        storage.remove(objects.map((object) => user.id + "/" + object.name)),
      );
    await checked(client.auth.admin.deleteUser(user.id));
    return reply({ deleted: true });
  } catch (error) {
    console.error(
      "Account deletion error",
      error instanceof Error ? error.name : "Unknown",
    );
    return reply({ error: "The account could not be deleted." }, 500);
  }
});
