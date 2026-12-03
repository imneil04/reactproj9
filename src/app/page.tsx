"use client";
import { useEffect, useState } from "react";
import { CONFIG } from "@/src/lib/config";

const MESSAGES: Record<string, string> = {
  unknown_name: "We couldn't find that name. Check the spelling.",
  invalid_number: "That number doesn't exist.",
  own_number: "That one's yours! Pick another (your try wasn't used).",
  would_strand: "Not that one, pick another (your try wasn't used).",
  taken: "Someone just grabbed that number. Pick another.",
  server_error: "Something went wrong. Try again.",
};

export default function Home() {
  const [name, setName] = useState("");
  const [numbers, setNumbers] = useState<{ number: number; taken: boolean }[]>([]);
  const [receiver, setReceiver] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = async () => {
    const res = await fetch("/api/draw");
    if (!res.ok) {
      setMessage("Couldn't load the draw. Check the server logs.");
      return;
    }
    const d = await res.json();
    setNumbers(d.numbers ?? []);
  };

  // Loads once when the page opens. There is no auto-refresh timer.
  useEffect(() => {
    refresh();
  }, []);

  const pick = async (number: number) => {
  if (!name.trim()) return setMessage("Type your name first!");
  if (busy || !confirm(`Pick #${number}? You only get one try, so choose wisely!`)) return;
  setBusy(true);
  const res = await fetch("/api/draw", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, number }),
  });
  const d = await res.json().catch(() => ({}));
  setBusy(false);
  if (d.receiver) {
    setReceiver(d.receiver);
    setMessage("");
  } else {
    setMessage(MESSAGES[d.error] ?? `${d.error}`);
  }
  refresh();
};

  return (
    <main className="min-h-screen bg-red-50 p-6 text-center">
      <h1 className="text-4xl font-bold text-red-700">🎄 Christmas Draw Lots 2026</h1>
      <div className="shadow-lg rounded-lg mb-2 w-50 mx-auto"><p className="mt-3 text-lg">Gift value: <b>{CONFIG.budget}</b></p></div>
      <p className="text-gray-800">Gift category: {CONFIG.category}</p>
      <p className="text-gray-800 mt-3 text-sm font-semibold">Please refresh the browser to see updated picker</p>
      <p className="text-sm mt-2"><span className="text-red-600 font-semibold">Note: </span>anything that is greyed out means someone has already picked it.</p>
      {receiver ? (
        <div className="mx-auto mt-10 max-w-sm rounded-2xl bg-white p-8 shadow">
          <p>You are gifting to…</p>
          <p className="mt-2 text-4xl font-bold text-green-700 animate-pulse">{receiver} 🎁</p>
          <p className="mt-4 text-sm text-gray-500">Please keep it secret!</p>
          <p className="mt-4 text-sm text-gray-700">You can now close this window.</p>
        </div>
      ) : (
        <>
          <input
            type="text"
            className="mt-6 w-64 rounded shadow-lg p-2 text-center"
            placeholder="Please type your first name"
            autoComplete="off"
            value={name}
            onChange={(e) => { setName(e.target.value); setMessage(""); }}
          />
          {message && <p className="mt-3 text-red-600">{message}</p>}
          <div className="mx-auto mt-8 grid max-w-xl grid-cols-3 gap-4 sm:grid-cols-4">
            {numbers.map(({ number, taken }) => (
              <button
                key={number}
                disabled={taken || busy}
                onClick={() => pick(number)}
                className="cursor-pointer rounded-xl bg-red-900 py-6 text-2xl font-bold text-white
                           hover:bg-green-700 disabled:cursor-not-allowed
                           disabled:bg-gray-300 disabled:text-gray-500"
              >
                {number}
              </button>
            ))}
          </div>
        </>
      )}
    </main>
  );
}

/**with PIN */
/*"use client";
import { useEffect, useState } from "react";
import { CONFIG } from "@/src/lib/config";

const MESSAGES: Record<string, string> = {
  bad_pin: "Wrong code. Please try again.",
  unknown_name: "Please select your name.",
  invalid_number: "Sorry, that number doesn't exist.",
  own_number: "That number is yours! Pick another (your try wasn't used).",
  would_strand: "Not that one, pick another (your try wasn't used).",
  taken: "Someone just grabbed that number. Pick another.",
  server_error: "Something went wrong. Try again.",
};

export default function Home() {
  const [pin, setPin] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [name, setName] = useState("");
  const [names, setNames] = useState<string[]>([]);
  const [numbers, setNumbers] = useState<{ number: number; taken: boolean }[]>([]);
  const [receiver, setReceiver] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async (p: string) => {
    const res = await fetch("/api/draw", { headers: { "x-draw-pin": p } });
    if (!res.ok) return false;
    const d = await res.json();
    setNames(d.names);
    setNumbers(d.numbers);
    return true;
  };

  const unlock = async () => {
    if (await load(pin)) {
      sessionStorage.setItem("draw-pin", pin);
      setUnlocked(true);
      setMessage("");
    } else {
      setMessage(MESSAGES.bad_pin);
    }
  };

  // Remember the code for this browser tab so a refresh doesn't ask again
  useEffect(() => {
    const saved = sessionStorage.getItem("draw-pin");
    if (saved) {
      load(saved).then((ok) => {
        if (ok) { setPin(saved); setUnlocked(true); }
      });
    }
  }, []);

  useEffect(() => {
    if (!unlocked) return;
    const t = setInterval(() => load(pin), 5000);
    return () => clearInterval(t);
  }, [unlocked, pin]);

  const pick = async (number: number) => {
    if (!name) return setMessage("Select your name first!");
    if (busy || !confirm(`Pick #${number}? You only get one try, so choose wisely!`)) return;
    setBusy(true);
    const d = await (
      await fetch("/api/draw", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-draw-pin": pin },
        body: JSON.stringify({ name, number }),
      })
    ).json();
    setBusy(false);
    if (d.receiver) {
      setReceiver(d.receiver);
      setMessage(d.error === "already_drawn" ? "You already drew, here's your result again." : "");
    } else {
      setMessage(MESSAGES[d.error] ?? "Something went wrong.");
    }
    load(pin);
  };

  return (
    <main className="min-h-screen bg-red-50 p-6 text-center">
      <h1 className="text-4xl font-bold text-red-700">🎄 Christmas Draw Lots</h1>
      <p className="mt-3 text-lg">Gift value: <b>{CONFIG.budget}</b></p>
      <p className="text-gray-700">Gift category: {CONFIG.category}</p>

      {!unlocked ? (
        <div className="mx-auto mt-10 max-w-xs rounded-2xl bg-white p-6 shadow">
          <p className="mb-3 font-medium">Enter the draw code</p>
          <input
            type="password"
            className="w-full rounded border p-2 text-center"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && unlock()}
            placeholder="Code"
          />
          <button
            onClick={unlock}
            className="mt-3 w-full rounded-xl bg-green-600 py-2 font-bold text-white hover:bg-green-700"
          >
            Unlock
          </button>
          {message && <p className="mt-3 text-red-600">{message}</p>}
        </div>
      ) : receiver ? (
        <div className="mx-auto mt-10 max-w-sm rounded-2xl bg-white p-8 shadow">
          <p>You are gifting to…</p>
          <p className="mt-2 text-4xl font-bold text-green-700">{receiver} 🎁</p>
          <p className="mt-4 text-sm text-gray-500">Keep it secret!</p>
        </div>
      ) : (
        <>
          <select
            className="mt-6 rounded border p-2"
            value={name}
            onChange={(e) => { setName(e.target.value); setMessage(""); }}
          >
            <option value="">Select your name</option>
            {names.map((n) => <option key={n}>{n}</option>)}
          </select>
          {message && <p className="mt-3 text-red-600">{message}</p>}
          <div className="mx-auto mt-8 grid max-w-xl grid-cols-3 gap-4 sm:grid-cols-4">
            {numbers.map(({ number, taken }) => (
              <button
                key={number}
                disabled={taken || busy}
                onClick={() => pick(number)}
                className="cursor-pointer rounded-xl bg-green-600 py-6 text-2xl font-bold text-white
                           hover:bg-green-700 disabled:cursor-not-allowed
                           disabled:bg-gray-300 disabled:text-gray-500"
              >
                {number}
              </button>
            ))}
          </div>
        </>
      )}
    </main>
  );
}  */

