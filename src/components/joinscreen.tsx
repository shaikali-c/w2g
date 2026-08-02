// components/JoinScreen.jsx
import React from "react"

interface JoinScreenProps {
  nameInput: string
  setNameInput: React.Dispatch<React.SetStateAction<string>>
  pic: number
  setPic: React.Dispatch<React.SetStateAction<number>>
  onJoin: () => void
}

function JoinScreen({
  nameInput,
  setNameInput,
  pic,
  setPic,
  onJoin,
}: JoinScreenProps) {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      onJoin()
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-neutral-950 p-6">
      <div className="w-full max-w-sm rounded-2xl border border-neutral-800 bg-neutral-900 p-8 shadow-xl">
        <h1 className="mb-2 text-center text-2xl font-semibold text-white">
          Let's Watch Together :)
        </h1>

        <p className="mb-6 text-center text-sm text-neutral-400">
          Pick a name and cat to join
        </p>

        <input
          autoFocus
          value={nameInput}
          onChange={(e) => setNameInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Your name"
          className="w-full rounded-xl border border-neutral-800 bg-neutral-950 px-4 py-3 text-white outline-none focus:border-neutral-600"
        />

        <div className="grid grid-cols-2 gap-4 py-6">
          <button
            onClick={() => setPic(0)}
            className={`relative w-30 overflow-hidden rounded-full transition-all ${
              pic === 0
                ? "scale-105 ring-4 ring-sky-400"
                : "opacity-70 hover:opacity-100"
            }`}
          >
            <img
              src="/aladdin.jpg"
              alt="Aladdin avatar"
              className="aspect-square h-30 w-full object-cover"
            />
          </button>

          <button
            onClick={() => setPic(1)}
            className={`relative w-30 overflow-hidden rounded-full transition-all ${
              pic === 1
                ? "scale-105 ring-4 ring-pink-500"
                : "opacity-70 hover:opacity-100"
            }`}
          >
            <img
              src="/cindrella.jpg"
              alt="Cinderella avatar"
              className="aspect-square h-30 w-full object-cover"
            />
          </button>
        </div>

        <button
          onClick={onJoin}
          className="mt-4 w-full rounded-xl bg-white py-3 font-medium text-black transition hover:bg-neutral-200 active:scale-95"
        >
          Join
        </button>
      </div>
    </div>
  )
}

export default JoinScreen
