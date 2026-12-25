import { useState } from "preact/hooks";
import { USERS } from "../data/definitions.js";
import { parseKey, signIn } from "../state/auth.js";
import { store } from "../state/appStore.js";

/** Shown when this browser has no key, or the saved key was rejected. */
export function SignIn({ rejected = false }) {
  const [text, setText] = useState("");
  const [error, setError] = useState(rejected ? "That sign-in link no longer works. Paste a new one." : "");

  function submit(event) {
    event.preventDefault();
    const parsed = parseKey(text);
    if (!parsed || !USERS[parsed.user]) {
      setError("That doesn't look like a sign-in link. Paste the whole link you were sent.");
      return;
    }
    setError("");
    signIn(parsed.key);
    store.showMine();
  }

  return (
    <div class="flex min-h-dvh items-center justify-center bg-ios-bg px-4 py-10">
      <form onSubmit={submit} class="w-full max-w-sm">
        <h1 class="text-center text-[28px] font-bold tracking-tight">Card Perks</h1>
        <p class="mt-2 text-center text-[15px] leading-snug text-ios-label2">
          Open the sign-in link you were sent, or paste it here. You'll stay signed in on this browser.
        </p>
        <input
          type="text"
          value={text}
          onInput={event => setText(event.currentTarget.value)}
          placeholder="Paste your sign-in link"
          autoComplete="off"
          autoCapitalize="off"
          spellcheck={false}
          aria-label="Sign-in link"
          class="mt-6 block w-full rounded-[10px] bg-white px-4 py-3 text-[17px] placeholder:text-ios-label3 focus:outline-none"
        />
        {error && <p role="alert" class="mt-2 px-1 text-[13px] text-ios-red">{error}</p>}
        <button
          type="submit"
          disabled={!text.trim()}
          class="mt-4 w-full rounded-[12px] bg-ios-blue py-3 text-[17px] font-semibold text-white disabled:opacity-40"
        >
          Sign In
        </button>
        <p class="mt-4 px-1 text-center text-[13px] leading-snug text-ios-label2">
          Don't have a link? Ask John for yours.
        </p>
      </form>
    </div>
  );
}
