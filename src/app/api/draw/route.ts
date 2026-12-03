import { NextResponse } from "next/server";
import { supabase } from "@/src/lib/supabase";

export const dynamic = "force-dynamic";

const clean = (s: string) => s.trim().replace(/\s+/g, " ").toLowerCase();

export async function GET() {
  const { data, error } = await supabase
    .from("draw")
    .select("number, picked_by")
    .order("number");
  if (error) {
    console.error("Supabase error:", error);
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
  return NextResponse.json({
    numbers: (data ?? []).map((n) => ({ number: n.number, taken: !!n.picked_by })),
  });
}

export async function POST(req: Request) {
  const { name, number } = await req.json();
  if (typeof name !== "string" || name.length > 100 || !Number.isInteger(number))
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });

  const [{ data: rows }, { data: people }] = await Promise.all([
    supabase.from("draw").select("number, receiver, picked_by"),
    supabase.from("participants").select("name"),
  ]);
  if (!rows || !people) return NextResponse.json({ error: "server_error" }, { status: 500 });

  // Match the typed name to the real one (ignores case and extra spaces)
  const person = people.find((p) => clean(p.name) === clean(name));
  if (!person) return NextResponse.json({ error: "unknown_name" });
  const me = person.name;

  const existing = rows.find((r) => r.picked_by === me);
  if (existing)

    //return NextResponse.json({ error: "already_drawn", receiver: existing.receiver });
    return NextResponse.json({ error: "sorry, this name has already picked or drawn." });

  const row = rows.find((r) => r.number === number);
  if (!row) return NextResponse.json({ error: "invalid_number" });
  if (row.picked_by) return NextResponse.json({ error: "taken" });
  if (row.receiver === me) return NextResponse.json({ error: "own_number" });

  // Guard: don't leave the last person stuck with their own number
  const open = rows.filter((r) => !r.picked_by);
  if (open.length === 2) {
    const other = open.find((r) => r.number !== number)!;
    const drawn = new Set(rows.map((r) => r.picked_by).filter(Boolean));
    const lastDrawer = people.find((p) => p.name !== me && !drawn.has(p.name))?.name;
    if (other.receiver === lastDrawer)
      return NextResponse.json({ error: "would_strand" });
  }

  // Atomic claim: succeeds only if the number is still unpicked
  const { data: claimed, error } = await supabase
    .from("draw")
    .update({ picked_by: me })
    .eq("number", number)
    .is("picked_by", null)
    .select("receiver");

  if (error?.code === "23505") return NextResponse.json({ error: "already_drawn" });
  if (error) return NextResponse.json({ error: "server_error" }, { status: 500 });
  if (!claimed?.length) return NextResponse.json({ error: "taken" });

  return NextResponse.json({ receiver: claimed[0].receiver });
}

//with PIN
/*import { NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { supabase } from "@/src/lib/supabase";

export const dynamic = "force-dynamic";

function pinOk(req: Request) {
  const given = Buffer.from(req.headers.get("x-draw-pin") ?? "");
  const real = Buffer.from(process.env.DRAW_PIN ?? "");
  return real.length > 0 && given.length === real.length && timingSafeEqual(given, real);
}

export async function GET(req: Request) {
  //if (!pinOk(req)) return NextResponse.json({ error: "bad_pin" }, { status: 401 });
  
  const [{ data: nums }, { data: people }] = await Promise.all([
    supabase.from("draw").select("number, picked_by").order("number"),
    supabase.from("participants").select("name").order("name"),
  ]);
  return NextResponse.json({
    numbers: (nums ?? []).map((n) => ({ number: n.number, taken: !!n.picked_by })),
    names: (people ?? []).map((p) => p.name),
  });
}

export async function POST(req: Request) {
  if (!pinOk(req)) return NextResponse.json({ error: "bad_pin" }, { status: 401 });

  const { name, number } = await req.json();
  if (typeof name !== "string" || !Number.isInteger(number))
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });

  const [{ data: rows }, { data: people }] = await Promise.all([
    supabase.from("draw").select("number, receiver, picked_by"),
    supabase.from("participants").select("name"),
  ]);
  if (!rows || !people) return NextResponse.json({ error: "server_error" }, { status: 500 });

  if (!people.some((p) => p.name === name))
    return NextResponse.json({ error: "unknown_name" });

  const existing = rows.find((r) => r.picked_by === name);
  if (existing)
    return NextResponse.json({ error: "already_drawn", receiver: existing.receiver });

  const row = rows.find((r) => r.number === number);
  if (!row) return NextResponse.json({ error: "invalid_number" });
  if (row.picked_by) return NextResponse.json({ error: "taken" });
  if (row.receiver === name) return NextResponse.json({ error: "own_number" });

  // Guard: don't leave the last person stuck with their own number
  const open = rows.filter((r) => !r.picked_by);
  if (open.length === 2) {
    const other = open.find((r) => r.number !== number)!;
    const drawn = new Set(rows.map((r) => r.picked_by).filter(Boolean));
    const lastDrawer = people.find((p) => p.name !== name && !drawn.has(p.name))?.name;
    if (other.receiver === lastDrawer)
      return NextResponse.json({ error: "would_strand" });
  }

  // Atomic claim: succeeds only if the number is still unpicked
  const { data: claimed, error } = await supabase
    .from("draw")
    .update({ picked_by: name })
    .eq("number", number)
    .is("picked_by", null)
    .select("receiver");

  if (error?.code === "23505") return NextResponse.json({ error: "already_drawn" });
  if (error) return NextResponse.json({ error: "server_error" }, { status: 500 });
  if (!claimed?.length) return NextResponse.json({ error: "taken" });

  return NextResponse.json({ receiver: claimed[0].receiver });
} */